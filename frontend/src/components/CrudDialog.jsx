import { useState } from "react";

function CrudDialog({ title, fields, initialValue, onSave, onClose, saving }) {
  const [values, setValues] = useState(() => {
    const initial = {};
    for (const field of fields) {
      const value = initialValue?.[field.name] ?? field.defaultValue ?? "";
      initial[field.name] =
        field.type === "select" && value && typeof value === "object"
          ? value._id
          : value;
    }
    return initial;
  });

  function handleChange(event) {
    const { name, value, type } = event.target;
    setValues((current) => ({
      ...current,
      [name]: type === "number" ? (value === "" ? "" : Number(value)) : value,
    }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSave(values);
  }

  return (
    <div
      className="crud-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) onClose();
      }}
    >
      <section
        className="crud-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="crud-dialog-title"
      >
        <h2 id="crud-dialog-title">{title}</h2>
        <form onSubmit={handleSubmit}>
          {fields.map((field) => (
            <label className="crud-field" key={field.name}>
              <span>{field.label}</span>
              {field.type === "select" ? (
                <select
                  name={field.name}
                  value={values[field.name] ?? ""}
                  onChange={handleChange}
                  required={field.required !== false}
                  disabled={field.disabled || saving}
                >
                  <option value="" disabled>
                    {field.placeholder || `Select ${field.label.toLowerCase()}`}
                  </option>
                  {field.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  name={field.name}
                  type={field.type || "text"}
                  value={values[field.name] ?? ""}
                  onChange={handleChange}
                  placeholder={field.placeholder || ""}
                  required={field.required !== false}
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  maxLength={field.maxLength}
                  disabled={saving}
                />
              )}
            </label>
          ))}
          <div className="crud-dialog-actions">
            <button
              type="button"
              className="crud-secondary"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" className="crud-primary" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default CrudDialog;
