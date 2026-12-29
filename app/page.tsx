"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { HER_NAME, PASSWORD, SUBTITLE, TAGLINE } from "@/lib/config";

interface FloatingHeart {
  left: string;
  delay: string;
  duration: string;
  size: number;
  opacity: number;
}

export default function GatePage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  const hearts = useMemo<FloatingHeart[]>(
    () =>
      Array.from({ length: 16 }, (_, i) => ({
        left: `${(i * 61 + 7) % 100}%`,
        delay: `${(i * 1.37) % 12}s`,
        duration: `${10 + (i % 5) * 3}s`,
        size: 12 + (i % 4) * 8,
        opacity: 0.12 + (i % 3) * 0.08,
      })),
    []
  );

  function submit(e: FormEvent) {
    e.preventDefault();
    if (password === PASSWORD) {
      try {
        sessionStorage.setItem("aria_unlocked", "1");
      } catch {
        /* ignore */
      }
      router.push("/chat");
    } else {
      setError(true);
      setShakeKey((k) => k + 1);
    }
  }

  return (
    <main className="gate-wrap">
      <div className="gate-glow" aria-hidden="true" />
      {hearts.map((h, i) => (
        <span
          key={i}
          className="floating-heart"
          aria-hidden="true"
          style={{
            left: h.left,
            animationDelay: h.delay,
            animationDuration: h.duration,
            fontSize: h.size,
            opacity: h.opacity,
          }}
        >
          {"\u2764\uFE0F"}
        </span>
      ))}

      <div className="gate-card" key={shakeKey}>
        <div className={error ? "shake" : ""}>
          <div className="avatar-ring">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/avatar.png" alt={HER_NAME} width={128} height={128} />
          </div>
        </div>

        <h1 className="gate-name font-display">{HER_NAME}</h1>
        <p className="gate-tagline">{TAGLINE}</p>
        <p className="gate-sub">{SUBTITLE}</p>

        <form onSubmit={submit} className="gate-form">
          <input
            type="password"
            className={`gate-input ${error ? "gate-input-error" : ""}`}
            placeholder="Enter the shared password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError(false);
            }}
            autoFocus
          />
          <button type="submit" className="btn-primary">
            Continue {"\u{1F495}"}
          </button>
        </form>

        <p className={`gate-error ${error ? "show" : ""}`}>
          wrong password, try again {"\u{1F494}"}
        </p>
      </div>

      <p className="gate-footer">made with {"\u{1F495}"} just for you</p>
    </main>
  );
}
