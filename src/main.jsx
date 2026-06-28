import React from "react";
import ReactDOM from "react-dom/client";
import CasinoApp from "./CasinoApp.jsx";

// Сообщаем Telegram, что приложение готово к показу, и разворачиваем
// его на всю высоту экрана — иначе Mini App открывается в "половинном"
// виде с возможностью свайпом закрыть случайно.
if (window.Telegram && window.Telegram.WebApp) {
  window.Telegram.WebApp.ready();
  window.Telegram.WebApp.expand();
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <CasinoApp />
  </React.StrictMode>
);
