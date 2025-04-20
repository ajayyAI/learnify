import { RichTextEditor } from '@/components/global/rich-text-editor';
import { ErrorMessage } from '@hookform/error-message';
import { Input } from '@learnify/design-system/components/ui/input';
import { Label } from '@learnify/design-system/components/ui/label';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import { Controller } from 'react-hook-form';
import type {
  Control,
  FieldErrors,
  FieldValues,
  UseFormRegister,
} from 'react-hook-form';

type FormGeneratorProps = {
  type?: 'text' | 'email' | 'password' | 'number';
  inputType: 'select' | 'input' | 'textarea' | 'rich-text' | 'array-input';
  options?: {
    value: string;
    label: string;
    id: string;
    disabled?: boolean;
  }[];
  label?: string;
  placeholder: string;
  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  register: UseFormRegister<any>;
  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  control?: Control<any>;
  name: string;
  errors: FieldErrors<FieldValues>;
  lines?: number;
  onFocus?: () => void;
};

export const FormGenerator = ({
  inputType,
  options = [],
  label,
  placeholder,
  register,
  control,
  name,
  errors,
  type,
  lines,
  onFocus,
}: FormGeneratorProps) => {
  const inputId = `input-${name}`;

  const ErrorMessageComponent = () => (
    <ErrorMessage
      errors={errors}
      name={name}
      render={({ message }) => (
        <p className="text-red-400 text-xs sm:text-sm">
          {message === 'Required' ? '' : message}
        </p>
      )}
    />
  );

  switch (inputType) {
    case 'input':
      return (
        <Label className="flex flex-col gap-2" htmlFor={inputId}>
          {label && label}
          <Input
            id={inputId}
            type={type}
            placeholder={placeholder}
            className="rounded-2xl border-white/30"
            autoComplete={
              type === 'password'
                ? 'current-password'
                : type === 'email'
                  ? 'email'
                  : 'on'
            }
            {...register(name)}
          />
          <ErrorMessageComponent />
        </Label>
      );
    case 'select': {
      if (!control) {
        return (
          <Label htmlFor={`select-${name}`} className="flex flex-col gap-2">
            {label && label}
            <select
              id={`select-${name}`}
              className="w-full rounded-2xl border-[1px] bg-transparent p-3"
              {...register(name)}
              onFocus={onFocus}
            >
              {options.map((option) => (
                <option
                  value={option.value}
                  key={option.id}
                  className="dark:bg-muted"
                  disabled={option.disabled}
                >
                  {option.label}
                </option>
              ))}
            </select>
            <ErrorMessageComponent />
          </Label>
        );
      }

      return (
        <Label htmlFor={`select-${name}`} className="flex flex-col gap-2">
          {label && label}
          <Controller
            name={name}
            control={control}
            render={({ field }) => (
              <select
                id={`select-${name}`}
                className="w-full rounded-2xl border-[1px] bg-transparent p-3"
                {...field}
                onFocus={onFocus}
              >
                {options.map((option) => (
                  <option
                    value={option.value}
                    key={option.id}
                    className="dark:bg-muted"
                    disabled={option.disabled}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          />
          <ErrorMessageComponent />
        </Label>
      );
    }
    case 'textarea':
      return (
        <Label className="flex flex-col gap-2" htmlFor={`textarea-${name}`}>
          {label && label}
          <Textarea
            className="rounded-2xl border-white/30"
            id={`textarea-${name}`}
            placeholder={placeholder}
            {...register(name)}
            rows={lines}
          />
          <ErrorMessageComponent />
        </Label>
      );
    case 'rich-text': {
      if (!control) {
        throw new Error('Control is required for rich-text input type');
      }

      return (
        <div className="flex flex-col gap-2">
          {label && <Label htmlFor={`rich-text-${name}`}>{label}</Label>}
          <Controller
            name={name}
            control={control}
            render={({ field }) => (
              <RichTextEditor
                id={`rich-text-${name}`}
                value={field.value || ''}
                onChange={field.onChange}
                error={errors[name]?.message as string}
              />
            )}
          />
        </div>
      );
    }
    default:
      return <></>;
  }
};
