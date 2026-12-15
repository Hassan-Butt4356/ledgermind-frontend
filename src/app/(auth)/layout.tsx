import { Icon } from "@/components/ui";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-wrap bg-bg">
      <aside className="flex flex-[1_1_480px] flex-col justify-between gap-12 bg-primary px-8 py-12 text-white sm:px-16 sm:py-14">
        <div className="flex items-center gap-3 text-xl font-semibold">{Icon.logo}LedgerMind</div>
        <div className="flex max-w-xl flex-col gap-6">
          <div className="h-px w-12 bg-accent" />
          <h1 className="text-4xl leading-[1.08] font-semibold tracking-tight sm:text-[52px]">
            Every rupee, <span className="text-[#7ee2b4]">accounted for</span> and explained.
          </h1>
          <p className="text-[17px] leading-relaxed text-nav-text">
            Import a bank statement and LedgerMind sorts each transaction, flags what looks unusual, and writes a
            monthly report whose numbers are checked against your own data.
          </p>
        </div>
        <ul className="grid grid-cols-1 gap-5 text-[13px] leading-normal text-nav-text sm:grid-cols-3">
          {[
            ["Private", "Your data is visible to your account only."],
            ["Exact", "Python computes every number."],
            ["Checked", "AI reports are fact-checked."],
          ].map(([title, text]) => (
            <li key={title} className="flex flex-col gap-1.5 border-t border-[#2a5a4e] pt-3.5">
              <span className="font-semibold text-[#7ee2b4]">{title}</span>
              {text}
            </li>
          ))}
        </ul>
      </aside>
      <main className="flex flex-[1_1_440px] items-center justify-center px-6 py-12 sm:px-16">
        <div className="flex w-full max-w-[420px] flex-col gap-7">{children}</div>
      </main>
    </div>
  );
}
