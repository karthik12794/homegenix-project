
import NotificationPanelBase from "./NotificationPanelBase";

export default function UserNotifications({ onClose }) {
  return (
    <NotificationPanelBase
      role="user"
      onClose={onClose}
    />
  );
}
