"use client";

import { useLayoutEffect, useState } from "react";
import Link from "next/link";
import { X } from "@phosphor-icons/react/dist/ssr/X";
import { AWARD } from "@/config/award";
import type { ListenLink } from "@/lib/award";
import styles from "./AwardCallout.module.css";

const CLOSED_KEY = `mc-award-closed:${AWARD.id}`;

function NewTabNote() {
  return <span className={styles.srOnly}> (opens in a new tab)</span>;
}

/**
 * The award, hung in the open top corner of the home hero. It scrolls away with
 * the page. The blur is a separate layer under the show list, so it softens the
 * photo and never the show buttons. Closing it is remembered on the device.
 */
export function AwardCallout({ listen }: { listen: ListenLink }) {
  const [closed, setClosed] = useState(false);

  // Before paint and before the hero entrance, so a visitor who closed it
  // never sees it flash. Storage throws when a browser blocks it.
  useLayoutEffect(() => {
    try {
      if (localStorage.getItem(CLOSED_KEY)) setClosed(true);
    } catch {}
  }, []);

  if (closed) return null;

  const close = () => {
    setClosed(true);
    try {
      localStorage.setItem(CLOSED_KEY, "1");
    } catch {}
  };

  return (
    <>
      <div className={styles.blur} aria-hidden="true" />
      <aside className={styles.callout} aria-label="Award">
        <div className={styles.inner}>
          <img
            className={styles.logo}
            src={AWARD.logo}
            alt={AWARD.logoAlt}
            width={432}
            height={306}
            decoding="async"
          />
          <p className={styles.lockup}>
            <span className={styles.title}>{AWARD.title}</span>{" "}
            <span className={styles.album}>{AWARD.album}</span>{" "}
            <span className={styles.category}>{AWARD.category}</span>
          </p>
          <div className={styles.links}>
            {listen.external ? (
              <a
                className={styles.link}
                href={listen.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                Listen
                <NewTabNote />
              </a>
            ) : (
              <Link className={styles.link} href={listen.href}>
                Listen
              </Link>
            )}
            <a
              className={styles.link}
              href={AWARD.presenterUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              {AWARD.presenter}
              <NewTabNote />
            </a>
          </div>
          <button type="button" className={styles.close} onClick={close} aria-label="Close award">
            <X weight="bold" aria-hidden="true" />
          </button>
        </div>
      </aside>
    </>
  );
}
