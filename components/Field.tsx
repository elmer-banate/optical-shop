export function Field({ label, name, defaultValue, type = "text", required, className = "" }: {
  label: string; name: string; defaultValue?: string | number | null; type?: string; required?: boolean; className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={name} className="lbl">{label}</label>
      <input id={name} name={name} type={type} defaultValue={defaultValue ?? ""} required={required} className="inp" />
    </div>
  );
}
