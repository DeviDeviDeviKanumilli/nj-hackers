import { useEffect, useState } from "react";
import Counter from "./reactbits/Counter/Counter";
import { event } from "../content";

const MINUTE = 60_000;

function remaining(target: number, now: number) {
  const left = Math.max(0, target - now);
  return {
    days: Math.floor(left / (24 * 60 * MINUTE)),
    hours: Math.floor(left / (60 * MINUTE)) % 24,
    minutes: Math.floor(left / MINUTE) % 60,
  };
}

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

// One line at the foot of the title screen: "Kickoff in 47 days 21 hours 30 min", with digits that
// roll like an arcade score (React Bits Counter). During the jam it counts down to the deadline.
export function Countdown({ className }: { className?: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  const start = Date.parse(event.kickoffAt);
  const end = Date.parse(event.endsAt);
  if (now >= end) return <p className={className}>That's a wrap. Thanks for jamming!</p>;

  const live = now >= start;
  const t = remaining(live ? end : start, now);
  const lead = live ? "Submissions close in" : "Kickoff in";
  const digits = (value: number, minDigits = 1) => (
    <Counter value={value} minDigits={minDigits} fontSize="1em" textColor="var(--cream)" tabular gap={0} padding={0} />
  );

  return (
    <p className={className} role="timer" aria-label={`${lead} ${t.days} days, ${t.hours} hours and ${t.minutes} minutes`}>
      <span aria-hidden="true">
        {lead} {digits(t.days)} {plural(t.days, "day", "days")} {digits(t.hours, 2)} {plural(t.hours, "hour", "hours")}{" "}
        {digits(t.minutes, 2)} min
      </span>
    </p>
  );
}
