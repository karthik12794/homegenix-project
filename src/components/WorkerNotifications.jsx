
import NotificationPanelBase from "./NotificationPanelBase";

export default function WorkerNotifications({ onClose }) {
  return (
    <NotificationPanelBase
      role="worker"
      onClose={onClose}
    />
  );
}
