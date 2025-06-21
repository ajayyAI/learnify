'use client';

import {
  Check,
  Clock,
  Eye,
  FileText,
  Info,
  Lightbulb,
  MousePointer,
  Move,
  Play,
  Save,
  Settings,
  Trash2,
} from 'lucide-react';

const ContentTypeSidebar = () => {
  const contentTypes = [
    {
      type: 'VIDEO',
      icon: Play,
      title: 'Video Lesson',
      description:
        'Upload video content with Mux integration for optimal streaming',
      features: [
        'HD video streaming',
        'Automatic transcoding',
        'Progress tracking',
        'Playback controls',
      ],
    },
    {
      type: 'DOCUMENT',
      icon: FileText,
      title: 'Document Lesson',
      description:
        'Create rich text content with embedded media and interactive elements',
      features: [
        'Rich text editor',
        'Image embedding',
        'Code blocks',
        'Interactive elements',
      ],
    },
  ];

  const bulkActions = [
    { icon: Trash2, label: 'Delete Selected', action: 'delete' },
    { icon: Move, label: 'Move to Chapter', action: 'move' },
    { icon: Eye, label: 'Toggle Preview', action: 'preview' },
  ];

  return (
    <div className="space-y-6">
      {/* Content Types Guide */}
      <div className="rounded-xl border-2 bg-card/50 p-4 backdrop-blur-sm">
        <h3 className="mb-4 flex items-center space-x-2 font-semibold text-foreground">
          <Info size={16} />
          <span>Content Types</span>
        </h3>

        <div className="space-y-4">
          {contentTypes.map((type) => {
            const IconComponent = type.icon;
            return (
              <div
                key={type.type}
                className="rounded-xl border-2 bg-background/50 p-3 backdrop-blur-sm"
              >
                <div className="mb-2 flex items-center space-x-2">
                  <IconComponent size={16} className="text-primary" />
                  <h4 className="font-medium text-foreground">{type.title}</h4>
                </div>

                <p className="mb-3 text-muted-foreground text-sm">
                  {type.description}
                </p>

                <ul className="space-y-1">
                  {type.features.map((feature, index) => (
                    <li
                      key={index}
                      className="flex items-center space-x-2 text-muted-foreground text-xs"
                    >
                      <Check size={12} className="text-green-500" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bulk Actions */}
      <div className="rounded-xl border-2 bg-card/50 p-4 backdrop-blur-sm">
        <h3 className="mb-4 flex items-center space-x-2 font-semibold text-foreground">
          <Settings size={16} />
          <span>Bulk Actions</span>
        </h3>

        <div className="space-y-2">
          {bulkActions.map((action) => {
            const IconComponent = action.icon;
            return (
              <button
                key={action.action}
                className="flex w-full items-center space-x-3 rounded-lg p-2 text-left transition-colors duration-200 hover:bg-background/50"
                disabled
              >
                <IconComponent size={14} className="text-muted-foreground" />
                <span className="text-muted-foreground text-sm">
                  {action.label}
                </span>
              </button>
            );
          })}

          <div className="border-border border-t pt-2">
            <p className="text-muted-foreground text-xs">
              Select multiple items to enable bulk actions
            </p>
          </div>
        </div>
      </div>

      {/* Quick Tips */}
      <div className="rounded-xl border-2 bg-accent/10 p-4 backdrop-blur-sm">
        <h3 className="mb-4 flex items-center space-x-2 font-semibold text-foreground">
          <Lightbulb size={16} className="text-yellow-500" />
          <span>Quick Tips</span>
        </h3>

        <div className="space-y-3 text-muted-foreground text-sm">
          <div className="flex items-start space-x-2">
            <MousePointer size={12} className="mt-1 text-primary" />
            <span>Drag and drop to reorder chapters and lessons</span>
          </div>

          <div className="flex items-start space-x-2">
            <Eye size={12} className="mt-1 text-primary" />
            <span>Mark lessons as free preview to attract students</span>
          </div>

          <div className="flex items-start space-x-2">
            <Clock size={12} className="mt-1 text-primary" />
            <span>Video durations will be automatically detected</span>
          </div>

          <div className="flex items-start space-x-2">
            <Save size={12} className="mt-1 text-primary" />
            <span>Changes are automatically saved as drafts</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContentTypeSidebar;
