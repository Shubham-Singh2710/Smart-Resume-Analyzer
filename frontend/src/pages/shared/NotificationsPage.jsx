import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Trash2, Check } from 'lucide-react';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader, EmptyState } from '../../components/common/UI';
import { formatRelativeTime, formatLabel } from '../../utils/format';

export default function NotificationsPage() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, deleteNotification } = useSocket();
  const navigate = useNavigate();
  const toast = useToast();

  const handleMarkAll = async () => {
    try {
      await markAllAsRead();
      toast.success('All notifications marked as read.');
    } catch {
      toast.error('Could not mark notifications as read.');
    }
  };

  return (
    <div>
      <PageHeader
        title="Notifications"
        description={`Real-time updates for applications, shortlisting, and job matches (${unreadCount} unread).`}
        actions={
          unreadCount > 0 && (
            <button onClick={handleMarkAll} className="btn-secondary">
              <CheckCheck className="w-4 h-4" />
              Mark all read
            </button>
          )
        }
      />

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="You will receive real-time alerts here when matching jobs are posted or application statuses change."
        />
      ) : (
        <div className="card divide-y divide-slate-100 overflow-hidden">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                !n.is_read ? 'bg-blue-50/40' : 'bg-white'
              }`}
            >
              <button
                onClick={async () => {
                  if (!n.is_read) await markAsRead(n.id);
                  if (n.link) navigate(n.link);
                }}
                className="text-left flex-1 min-w-0"
              >
                <div className="flex flex-wrap items-center gap-2">
                  {!n.is_read && <span className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />}
                  <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                    {formatLabel(n.type)}
                  </span>
                </div>
                <p className="text-sm text-slate-600 mt-1">{n.message}</p>
                <p className="text-xs text-slate-400 mt-1.5">{formatRelativeTime(n.created_at)}</p>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                {!n.is_read && (
                  <button
                    onClick={() => markAsRead(n.id)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-blue-600"
                    title="Mark as read"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                )}
                <button
                  onClick={() => deleteNotification(n.id)}
                  className="p-2 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  title="Delete notification"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
