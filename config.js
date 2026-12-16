/* ==========================================================================
   CENTRAL CONFIGURATION
   Edit ONLY this file to customise the invitation for a new couple.
   (This file is public. Never put secret keys here — only the Supabase
   Project URL and the publishable / anon key.)
   ========================================================================== */

window.WEDDING_CONFIG = {
  /* ---- Couple ---------------------------------------------------------- */
  brideName: "Nafisah",
  groomName: "Umair Al Atsary",

  /* ---- Date ------------------------------------------------------------ */
  // ISO format: YYYY-MM-DD. The Indonesian display ("Sabtu, 26 Desember 2026")
  // is generated automatically from this value.
  weddingDate: "2026-12-26",
  // Optional: set a custom text to override the automatic display, e.g.
  // "Sabtu, 26 Desember 2026". Leave empty ("") to auto-generate.
  weddingDateDisplay: "",

  /* ---- Opening page text (Latin letters only) -------------------------- */
  greeting: "Bismillahirrahmanirrahim",
  eyebrow: "PERNIKAHAN",
  openButtonLabel: "Buka Undangan",

  /* ---- Doa dan Ucapan page text ---------------------------------------- */
  wishesHeading: "Doa dan Ucapan",
  wishesIntro:
    "Kami ucapkan Jazaakumullahu Khairan Katsiraa atas doa restunya untuk pernikahan kami.",
  /* ---- Background music ------------------------------------------------ */
  // Replace with a LICENSED audio file. Put it in /assets/audio/ and keep the
  // path below, or use any direct https URL to an .mp3 / .m4a file.
  // Leave "" to disable music (the floating button is hidden).
  musicUrl: "assets/audio/music.mp3",
  musicVolume: 0.55, // 0.0 – 1.0

  /* ---- Supabase (public values only) ----------------------------------- */
  // Supabase dashboard → Project Settings → API
 supabaseUrl: "https://vnbpmlbwdmuqqljfxnyn.supabase.co",
supabaseKey: "sb_publishable_gOWWmS_WmD_nm7RSOoodUg_3WGBixEG",
wishesTable: "wishes",
wishesApiUrl: "https://script.google.com/macros/s/AKfycbxGvspTX2rt-R3YcieFnPNT7JVOitaLn_5KrrK33YVkqAPogMgJA1vhZKxx5OV48c7nuQ/exec",
wishesPageSize: 20
}
