import { AlertCircle, CheckCircle, Clock, Loader2 } from 'lucide-react';
import type React from 'react';

interface StatusIndicatorProps {
  status: 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';
  type: 'video' | 'image';
  className?: string;
}

const StatusIndicator: React.FC<StatusIndicatorProps> = ({
  status,
  type,
  className = '',
}) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'PENDING':
        return {
          icon: <Clock size={16} className="text-muted-foreground" />,
          text: `${type === 'video' ? 'Video' : 'Image'} uploaded, processing will begin shortly`,
          variant: 'secondary',
        };
      case 'PROCESSING':
        return {
          icon: (
            <Loader2 className="animate-spin text-muted-foreground" size={16} />
          ),
          text: `Processing ${type}... This may take a few minutes`,
          variant: 'secondary',
        };
      case 'READY':
        return {
          icon: <CheckCircle size={16} className="text-green-600" />,
          text: `${type === 'video' ? 'Video' : 'Image'} ready`,
          variant: 'success',
        };
      case 'FAILED':
        return {
          icon: <AlertCircle size={16} className="text-destructive" />,
          text: `${type === 'video' ? 'Video' : 'Image'} processing failed. Please try uploading again.`,
          variant: 'destructive',
        };
      default:
        return null;
    }
  };

  const config = getStatusConfig();
  if (!config) return null;

  return (
    <div
      className={`flex items-center space-x-2 rounded-lg border p-3 text-sm ${className}`}
    >
      {config.icon}
      <span>{config.text}</span>
    </div>
  );
};

export default StatusIndicator;
