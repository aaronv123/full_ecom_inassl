import mongoose from "mongoose";
import Appointment from "../models/appointments.js";
import User from "../models/users.js";
import {
  appointmentTimeSlots,
  serviceOptions,
} from "../utils/serviceCatalog.js";

const appointmentPopulation = [
  { path: "customer", select: "fullName email" },
  { path: "seller", select: "fullName storeName serviceLocation" },
];
const activeAppointmentStatuses = ["Requested", "Confirmed"];

function manilaDateAndTime() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const value = (type) => parts.find((part) => part.type === type)?.value;
  return {
    date: `${value("year")}-${value("month")}-${value("day")}`,
    time: `${value("hour")}:${value("minute")}`,
  };
}

function isValidCalendarDate(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  return (
    !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === date
  );
}

function createSlotReservationKey(sellerId, date, time) {
  return `${sellerId.toString()}:${date}:${time}`;
}

function isValidFutureManilaDateTime(date, time) {
  if (!isValidCalendarDate(date) || !appointmentTimeSlots.includes(time)) return false;

  const current = manilaDateAndTime();
  return date > current.date || (date === current.date && time > current.time);
}

function hasAppointmentStarted(date, time) {
  const current = manilaDateAndTime();
  return date < current.date || (date === current.date && time <= current.time);
}

export function getServiceCatalog(req, res) {
  res.json({ options: serviceOptions, timeSlots: appointmentTimeSlots });
}

export async function listServiceProviders(req, res, next) {
  try {
    const providers = await User.find({
      role: { $in: ["Seller", "Store administrator"] },
      serviceLocation: { $exists: true, $ne: "" },
    })
      .select("storeName serviceLocation")
      .sort({ storeName: 1 })
      .lean();

    res.json(
      providers.map((provider) => ({
        id: provider._id,
        storeName: provider.storeName,
        serviceLocation: provider.serviceLocation,
      }))
    );
  } catch (error) {
    next(error);
  }
}

export async function getAppointmentAvailability(req, res, next) {
  const { sellerId, date } = req.query ?? {};
  const currentDate = manilaDateAndTime().date;
  if (
    typeof sellerId !== "string" ||
    !mongoose.isValidObjectId(sellerId) ||
    !isValidCalendarDate(date) ||
    date < currentDate
  ) {
    return res.status(400).json({
      message: "Choose a valid service provider and a date from today onward.",
    });
  }

  try {
    const provider = await User.findOne({
      _id: sellerId,
      role: { $in: ["Seller", "Store administrator"] },
      serviceLocation: { $exists: true, $ne: "" },
    }).select("_id");
    if (!provider) {
      return res.status(400).json({
        message: "That service provider is unavailable. Choose a provider with a saved service location.",
      });
    }

    const unavailableTimes = await Appointment.distinct("appointmentTime", {
      seller: provider._id,
      appointmentDate: date,
      status: { $in: activeAppointmentStatuses },
    });
    res.json({ unavailableTimes });
  } catch (error) {
    next(error);
  }
}

export async function listAppointments(req, res, next) {
  try {
    const query = req.user.role === "Customer"
      ? { customer: req.user._id }
      : { seller: req.user._id };
    const appointments = await Appointment.find(query)
      .populate(appointmentPopulation)
      .sort({ appointmentDate: 1, appointmentTime: 1, createdAt: -1 });
    res.json(appointments);
  } catch (error) {
    next(error);
  }
}

export async function createAppointment(req, res, next) {
  const {
    sellerId,
    serviceTypeId,
    appointmentDate,
    appointmentTime,
    deviceModel,
    contactPhone,
    issueDetails = "",
  } = req.body ?? {};
  const selectedService = serviceOptions.find((option) => option.id === serviceTypeId);

  if (
    typeof sellerId !== "string" ||
    !mongoose.isValidObjectId(sellerId) ||
    !selectedService ||
    !isValidFutureManilaDateTime(appointmentDate, appointmentTime) ||
    typeof deviceModel !== "string" ||
    !deviceModel.trim() ||
    deviceModel.trim().length > 100 ||
    typeof contactPhone !== "string" ||
    !/^\d{7,15}$/.test(contactPhone) ||
    typeof issueDetails !== "string" ||
    issueDetails.trim().length > 1000
  ) {
    return res.status(400).json({
      message: "Choose a provider, service, future date and available time, and enter valid device and contact details.",
    });
  }

  try {
    const provider = await User.findOne({
      _id: sellerId,
      role: { $in: ["Seller", "Store administrator"] },
      serviceLocation: { $exists: true, $ne: "" },
    }).select("_id");
    if (!provider) {
      return res.status(400).json({
        message: "That service provider is unavailable. Choose a provider with a saved service location.",
      });
    }

    const existingBooking = await Appointment.exists({
      seller: provider._id,
      appointmentDate,
      appointmentTime,
      status: { $in: activeAppointmentStatuses },
    });
    if (existingBooking) {
      return res.status(409).json({
        message: "That time was just requested or booked. Choose another available time.",
      });
    }

    const appointment = await Appointment.create({
      customer: req.user._id,
      seller: provider._id,
      serviceTypeId: selectedService.id,
      serviceCategory: selectedService.category,
      serviceType: selectedService.name,
      appointmentDate,
      appointmentTime,
      deviceModel: deviceModel.trim(),
      contactPhone: contactPhone.trim(),
      issueDetails: issueDetails.trim(),
      estimateMin: selectedService.estimateMin,
      estimateMax: selectedService.estimateMax,
      paymentMethod: "Cash",
      slotReservationKey: createSlotReservationKey(
        provider._id,
        appointmentDate,
        appointmentTime
      ),
    });

    await appointment.populate(appointmentPopulation);
    res.status(201).json(appointment);
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.slotReservationKey) {
      return res.status(409).json({
        message: "That time was just requested or booked. Choose another available time.",
      });
    }
    next(error);
  }
}

export async function updateAppointmentStatus(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: "Invalid appointment ID." });
  }

  const { status, confirmedPrice } = req.body ?? {};
  if (!["Confirmed", "Declined", "Completed"].includes(status)) {
    return res.status(400).json({ message: "Choose a valid appointment status." });
  }

  try {
    const appointment = await Appointment.findOne({
      _id: req.params.id,
      seller: req.user._id,
    }).select("+slotReservationKey");
    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found." });
    }

    if (appointment.status === "Requested" && status === "Confirmed") {
      if (!isValidFutureManilaDateTime(appointment.appointmentDate, appointment.appointmentTime)) {
        return res.status(409).json({
          message: "This appointment time has passed. Decline the request and ask the customer to book a new time.",
        });
      }
      if (
        !Number.isInteger(confirmedPrice) ||
        confirmedPrice < appointment.estimateMin ||
        confirmedPrice > appointment.estimateMax
      ) {
        return res.status(400).json({
          message: `Enter a confirmed price from ₱${appointment.estimateMin} to ₱${appointment.estimateMax}.`,
        });
      }
      const conflictingAppointment = await Appointment.exists({
        _id: { $ne: appointment._id },
        seller: appointment.seller,
        appointmentDate: appointment.appointmentDate,
        appointmentTime: appointment.appointmentTime,
        status: { $in: activeAppointmentStatuses },
      });
      if (conflictingAppointment) {
        return res.status(409).json({
          message: "Another active request already uses this time. Decline that request before confirming this one.",
        });
      }
      if (!appointment.slotReservationKey) {
        appointment.slotReservationKey = createSlotReservationKey(
          appointment.seller,
          appointment.appointmentDate,
          appointment.appointmentTime
        );
      }
      appointment.confirmedPrice = confirmedPrice;
      appointment.basicCleaningIncluded =
        appointment.serviceCategory === "Repair & Troubleshoot" &&
        confirmedPrice >= 2000;
    } else if (appointment.status === "Requested" && status === "Declined") {
      if (confirmedPrice !== undefined) {
        return res.status(400).json({ message: "A declined appointment cannot have a confirmed price." });
      }
    } else if (appointment.status === "Confirmed" && status === "Completed") {
      if (confirmedPrice !== undefined) {
        return res.status(400).json({ message: "The confirmed price cannot be changed after confirmation." });
      }
      if (!hasAppointmentStarted(appointment.appointmentDate, appointment.appointmentTime)) {
        return res.status(409).json({
          message: "An appointment cannot be completed before its scheduled start time.",
        });
      }
      appointment.slotReservationKey = undefined;
    } else {
      return res.status(409).json({
        message: `An appointment with status ${appointment.status} cannot be changed to ${status}.`,
      });
    }

    if (status === "Declined") appointment.slotReservationKey = undefined;
    appointment.status = status;
    await appointment.save();
    await appointment.populate(appointmentPopulation);
    res.json(appointment);
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.slotReservationKey) {
      return res.status(409).json({
        message: "Another appointment has already reserved this time.",
      });
    }
    next(error);
  }
}
