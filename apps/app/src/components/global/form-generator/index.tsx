import { ErrorMessage } from '@hookform/error-message';
import { Input } from '@learnify/design-system/components/ui/input';
import { Label } from '@learnify/design-system/components/ui/label';
import { Textarea } from '@learnify/design-system/components/ui/textarea';
import type {
  FieldErrors,
  FieldValues,
  UseFormRegister,
} from 'react-hook-form';

type FormGeneratorProps = {
  type?: 'text' | 'email' | 'password' | 'number';
  inputType: 'select' | 'input' | 'textarea';
  options?: { value: string; label: string; id: string }[];
  label?: string;
  placeholder: string;
  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  register: UseFormRegister<any>;
  name: string;
  errors: FieldErrors<FieldValues>;
  lines?: number;
  onFocus?: () => void;
};

export const FormGenerator = ({
  inputType,
  options,
  label,
  placeholder,
  register,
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
    case 'select':
      return (
        <Label htmlFor={`select-${name}`} className="flex flex-col gap-2">
          {label && label}
          <select
            id={`select-${name}`}
            className="w-full rounded-2xl border-[1px] bg-transparent p-3"
            {...register(name)}
            onFocus={onFocus}
          >
            {options?.length &&
              options.map((option) => (
                <option
                  value={option.value}
                  key={option.id}
                  className="dark:bg-muted"
                >
                  {option.label}
                </option>
              ))}
          </select>
          <ErrorMessageComponent />
        </Label>
      );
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
    default:
      return <></>;
  }
};
