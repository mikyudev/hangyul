type GuardianErrorAlertProps = {
  message: string;
  className?: string;
};

export function GuardianErrorAlert({ message, className = "" }: GuardianErrorAlertProps) {
  if (!message) return null;

  return (
    <p className={`rounded-[10px] border border-[#F5C7C7] bg-[#FFF5F5] p-5 text-[15px] text-[#C03434] ${className}`}>
      {message}
    </p>
  );
}
