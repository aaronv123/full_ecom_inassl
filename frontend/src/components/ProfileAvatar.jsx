import { profileAvatars } from "./profileAvatars.js";
import "./ProfileAvatar.css";

const avatarArtwork = {
  classic: (
    <>
      <circle cx="32" cy="22" r="9" />
      <path d="M15 57c1.5-11 7.3-17 17-17s15.5 6 17 17" />
    </>
  ),
  briar: (
    <>
      <path d="M7 62c2-13 10-21 25-21s23 8 25 21" fill="#143522" stroke="#b6e783" />
      <path d="M18 45 13 57h38l-5-12-8-4H25z" fill="#286342" />
      <path d="M19 26c0-11 5-18 13-18s13 7 13 18v7c0 8-6 14-13 14s-13-6-13-14z" fill="#102619" stroke="#75c477" />
      <path d="m20 22-8-8 2 17 6-4m24-5 8-8-2 17-6-4" fill="#286342" stroke="#b6e783" />
      <path d="m22 31 8-3 3 2 3-2 8 3-2 7-9 4-9-4z" fill="#d4c477" />
      <path d="m28 51 4 5 4-5" fill="#91d58a" />
    </>
  ),
  runner: (
    <>
      <path d="M6 62c2-14 11-21 26-21s24 7 26 21" fill="#0d2b1d" stroke="#b6e783" />
      <path d="m12 45 11-6 9 5 9-5 11 6-5 12H17z" fill="#277354" />
      <path d="m17 24 6-12 9-5 9 5 6 12-4 14-11 8-11-8z" fill="#153d36" stroke="#86dfba" />
      <path d="m16 23-8-8 3 19 7-4m30-7 8-8-3 19-7-4" fill="#245746" stroke="#b6e783" />
      <path d="m20 26 11-3 2 2 2-2 11 3-3 8-10 4-10-4z" fill="#7fd8c5" />
      <path d="m24 49 8 4 8-4" fill="none" stroke="#e0c779" />
    </>
  ),
  granite: (
    <>
      <path d="M4 62c2-15 12-22 28-22s26 7 28 22" fill="#17341f" stroke="#c7a95d" />
      <path d="m8 46 12-8 12 5 12-5 12 8-4 12H12z" fill="#41643c" />
      <path d="m20 17 5-8h14l5 8v14l-7 10H27l-7-10z" fill="#9eaa83" stroke="#e2cc7a" />
      <path d="m18 20-7-5 2 16 8-4m25-7 7-5-2 16-8-4" fill="#294a32" stroke="#c7a95d" />
      <path d="m22 25 7 2 3-2 3 2 7-2-2 7-8 4-8-4z" fill="#182d20" />
      <path d="m27 48 5-4 5 4-1 7h-8z" fill="#e2bd5b" />
      <path d="m19 51 4 6m22-6-4 6" stroke="#90c47b" />
    </>
  ),
  circuit: (
    <>
      <path d="M7 62c2-14 11-21 25-21s23 7 25 21" fill="#0d251a" stroke="#b6e783" />
      <path d="m12 46 11-7 9 5 9-5 11 7-4 12H16z" fill="#27503c" />
      <path d="m20 17 5-8h14l5 8v15l-7 9H27l-7-9z" fill="#142d27" stroke="#d4bd70" />
      <path d="m18 23-8-7 3 18 7-4m26-7 8-7-3 18-7-4" fill="#1d4c3a" stroke="#75d3ae" />
      <path d="m22 25 8-3 2 2 2-2 8 3-3 8-7 3-7-3z" fill="#8fe0bc" />
      <path d="M26 50h4v4h4v-4h4m-12 7h12" fill="none" stroke="#e2c76e" />
      <circle cx="16" cy="51" r="2" fill="#e2c76e" />
      <circle cx="48" cy="51" r="2" fill="#e2c76e" />
    </>
  ),
  hexlight: (
    <>
      <path d="M7 62c2-14 11-21 25-21s23 7 25 21" fill="#10291c" stroke="#c9b76a" />
      <path d="m13 46 10-7 9 5 9-5 10 7-4 12H17z" fill="#254c36" />
      <path d="M19 25c0-11 5-17 13-17s13 6 13 17v6c0 8-6 14-13 14s-13-6-13-14z" fill="#183528" stroke="#9bd489" />
      <path d="m21 28 7-3 4 2 4-2 7 3-3 8-8 4-8-4z" fill="#c1d58d" />
      <path d="m12 15 4 4-4 4-4-4zm40 0 4 4-4 4-4-4zM32 4l4 4-4 4-4-4z" fill="#b9a65a" />
      <path d="M32 46v8m-8 4h16m-12-8h8" stroke="#e0c66e" />
    </>
  ),
  nightstar: (
    <>
      <path d="M5 62c2-15 12-22 27-22s25 7 27 22" fill="#10291d" stroke="#b6e783" />
      <path d="M11 46 20 39l12 5 12-5 9 7-4 13H15z" fill="#274b37" />
      <path d="M18 28c0-13 5-20 14-20 10 0 15 8 14 21l-2 8-7 8H25l-8-10z" fill="#163325" stroke="#d4bc6d" />
      <path d="M19 22c3-8 8-11 13-11s10 3 13 11l-3 8-10-4-10 4z" fill="#315c41" />
      <path d="m22 29 7-2 3 2 3-2 7 2-2 6-8 3-8-3z" fill="#8ed19a" />
      <path d="m32 44 2 5 5 .5-4 3 1.5 5-4.5-3-4.5 3 1.5-5-4-3 5-.5z" fill="#e4ca72" stroke="#e4ca72" />
    </>
  ),
  crownfire: (
    <>
      <path d="M5 62c2-15 12-22 27-22s25 7 27 22" fill="#132c1d" stroke="#c8aa61" />
      <path d="m10 46 11-8 11 5 11-5 11 8-4 13H14z" fill="#31553a" />
      <path d="M18 24c0-10 5-15 14-15s14 5 14 15v9l-7 10H25l-7-10z" fill="#172d20" stroke="#d6bf70" />
      <path d="m19 19 2-10 7 7 4-12 4 12 7-7 2 10z" fill="#356644" stroke="#d6bf70" />
      <path d="m22 29 7-2 3 2 3-2 7 2-2 7-8 3-8-3z" fill="#d4cb9b" />
      <path d="m26 49 6 4 6-4m-11 8h10" stroke="#e0c66e" />
    </>
  ),
  astral: (
    <>
      <path d="M7 62c2-15 11-22 25-22s23 7 25 22" fill="#10281b" stroke="#b6e783" />
      <path d="m12 46 10-8 10 5 10-5 10 8-4 13H16z" fill="#224735" />
      <path d="M18 27c0-12 5-19 14-19s14 7 14 19v7L37 45H27l-9-11z" fill="#193429" stroke="#93d4b0" />
      <path d="M20 24c4-5 8-7 12-7s8 2 12 7" fill="none" stroke="#d5bb68" />
      <path d="m22 30 7-2 3 2 3-2 7 2-2 6-8 3-8-3z" fill="#a5d9bb" />
      <path d="M12 17c10 2 16 7 20 15m20-15c-10 2-16 7-20 15" fill="none" stroke="#c8b568" />
      <circle cx="12" cy="17" r="2" fill="#e0ca7a" />
      <circle cx="52" cy="17" r="2" fill="#e0ca7a" />
      <circle cx="32" cy="10" r="2" fill="#e0ca7a" />
    </>
  ),
  vanguard: (
    <>
      <path d="M5 62c2-15 12-22 27-22s25 7 27 22" fill="#112c1c" stroke="#c4b566" />
      <path d="m9 46 11-8 12 5 12-5 11 8-4 13H13z" fill="#315b3b" />
      <path d="m19 20 5-9h16l5 9v14l-7 10H26l-7-10z" fill="#19382a" stroke="#8fd7a2" />
      <path d="m17 24-7-5 3 16 7-4m27-7 7-5-3 16-7-4" fill="#28533c" stroke="#d0bb6c" />
      <path d="m22 27 8-2 2 2 2-2 8 2-3 8-7 4-7-4z" fill="#a8d7a1" />
      <path d="m26 49 6 7 6-7-6 2z" fill="#e0c66e" />
    </>
  ),
};

function ProfileAvatar({ avatarId = "default", className = "" }) {
  const avatar = profileAvatars.find((option) => option.id === avatarId) || profileAvatars[0];
  return (
    <div
      className={`profile-avatar-art profile-avatar-art--${avatar.id} ${className}`.trim()}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" focusable="false">
        {avatarArtwork[avatar.motif]}
      </svg>
    </div>
  );
}

export default ProfileAvatar;
