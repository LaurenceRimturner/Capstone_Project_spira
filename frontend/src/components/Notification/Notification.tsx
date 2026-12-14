import { createPortal } from "react-dom";
import FadeUpDown from "../../animations/FadeUpDown";
import type { NotificationProps } from "../../types";

export default function Notification({ message, type }: NotificationProps) {
  const notification = (
    <p role="alert" data-type={type}>
      {message}
    </p>
  );
  const container = document.getElementById("notifications");

  return container
    ? createPortal(<FadeUpDown>{notification}</FadeUpDown>, container)
    : notification;
}
