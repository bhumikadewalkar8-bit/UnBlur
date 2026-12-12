// From Uiverse.io by nazar-gavrylyk - https://uiverse.io/nazar-gavrylyk/evil-dragon-24
// MIT License, Copyright (c) nazar-gavrylyk (Nazar)
import { useState } from "react";
import "./DownloadSwitch.css";

function DownloadSwitch({ label, onDownload, disabled = false }) {
  const [checked, setChecked] = useState(false);

  function handleChange(event) {
    const isChecked = event.currentTarget.checked;
    setChecked(isChecked);

    if (isChecked) {
      onDownload();
    }
  }

  return (
    <label className="download-switch">
      <input
        className="download-switch-input"
        type="checkbox"
        checked={checked}
        onChange={handleChange}
        disabled={disabled}
        aria-label={label}
      />
      <span className="download-switch-circle" aria-hidden="true">
        <svg
          className="download-switch-icon"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <path
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.5"
            d="M12 19V5m0 14-4-4m4 4 4-4"
          />
        </svg>
        <span className="download-switch-square" />
      </span>
      <span className="download-switch-title" aria-hidden="true">Download</span>
      <span className="download-switch-title" aria-hidden="true">Open</span>
    </label>
  );
}

export default DownloadSwitch;
