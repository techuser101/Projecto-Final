import React from 'react';

export interface GlassInputProps {
  label?: string;
  placeholder?: string;
  type?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  autoComplete?: string;
  className?: string;
}

export const GlassInput = ({ label, placeholder, type = "text", value, onChange, autoComplete, className = "" }: GlassInputProps) => (
  <div className={className}>
    {label && <label className="text-sm font-medium text-muted-foreground mb-1.5 block">{label}</label>}
    <div className="rounded-2xl border border-border bg-foreground/5 backdrop-blur-sm transition-colors focus-within:border-violet-400/70 focus-within:bg-violet-500/10">
      <input
        type={type}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className="w-full bg-transparent text-sm p-4 rounded-2xl focus:outline-none text-foreground placeholder:text-muted-foreground/60"
      />
    </div>
  </div>
);

interface SignInPageProps {
  title?: React.ReactNode;
  description?: React.ReactNode;
  heroImageSrc?: string;
  children?: React.ReactNode;
}

export const SignInPage: React.FC<SignInPageProps> = ({
  title = <span className="font-light text-white tracking-tighter">Welcome</span>,
  description = "Access your account and continue your journey with us",
  heroImageSrc,
  children,
}) => {
  return (
    <div className="min-h-[100dvh] flex flex-col md:flex-row font-sans w-full overflow-hidden bg-black">
      <section className="flex-1 overflow-y-auto flex items-center justify-center p-6 md:p-8">
        <div className="w-full max-w-md py-8">
          <div className="flex flex-col gap-6">
            <h1 className="animate-element animate-delay-100 text-3xl md:text-4xl font-semibold leading-tight text-white">{title}</h1>
            <p className="animate-element animate-delay-200 text-white/60">{description}</p>
            {children}
          </div>
        </div>
      </section>
      {heroImageSrc && (
        <section className="hidden md:block flex-1 relative p-4">
          <div className="h-full w-full rounded-3xl overflow-hidden">
            <img src={heroImageSrc} alt="" className="h-full w-full object-cover animate-slide-right animate-delay-300" />
          </div>
        </section>
      )}
    </div>
  );
};
