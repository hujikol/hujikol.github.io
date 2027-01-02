"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { SITE_PROFILE } from "@/lib/portfolio-data";
import {
  OPEN_RESUME_GATE_EVENT,
  RESUME_GATE_HEADER_NAME,
  RESUME_GATE_HEADER_VALUE,
  RESUME_PASSWORD_MAX_LENGTH,
} from "@/lib/resume-auth";

const CLIENT_CONTROL_CHAR_RE = /[\u0000-\u001F\u007F]/;

export function ResumeGateDialog() {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const pdfBlobUrlRef = useRef<string | null>(null);
  const titleId = useId();
  const descId = useId();
  const errorId = useId();
  const inputId = useId();

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState<"idle" | "verifying" | "unlocked">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const revokePdfUrl = useCallback(() => {
    if (pdfBlobUrlRef.current) {
      URL.revokeObjectURL(pdfBlobUrlRef.current);
      pdfBlobUrlRef.current = null;
    }
    setPdfUrl(null);
  }, []);

  const resetDialogState = useCallback(() => {
    revokePdfUrl();
    setPassword("");
    setShowPassword(false);
    setStatus("idle");
    setErrorMessage("");
  }, [revokePdfUrl]);

  // Block background wheel/touch scrolling while modal is open without mutating root overflow or shifting scrollbars.
  useEffect(() => {
    if (!isOpen) return;
    const blockBackgroundScroll = (event: WheelEvent | TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest(".resume-pdf-frame-wrap")) {
        return;
      }
      event.preventDefault();
    };
    const blockScrollKeys = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.tagName === "INPUT" || target?.tagName === "TEXTAREA") return;
      if (
        event.key === "ArrowDown" ||
        event.key === "ArrowUp" ||
        event.key === "PageDown" ||
        event.key === "PageUp" ||
        event.key === "Home" ||
        event.key === "End" ||
        event.key === " "
      ) {
        event.preventDefault();
      }
    };
    window.addEventListener("wheel", blockBackgroundScroll, { passive: false });
    window.addEventListener("touchmove", blockBackgroundScroll, { passive: false });
    window.addEventListener("keydown", blockScrollKeys);
    return () => {
      window.removeEventListener("wheel", blockBackgroundScroll);
      window.removeEventListener("touchmove", blockBackgroundScroll);
      window.removeEventListener("keydown", blockScrollKeys);
    };
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleOpen = () => {
      resetDialogState();
      if (!dialog.open) {
        dialog.showModal();
      }
      setIsOpen(true);
      window.requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
    };

    const handleClose = () => {
      dialog.returnValue = "";
      setIsOpen(false);
      resetDialogState();
    };

    window.addEventListener(OPEN_RESUME_GATE_EVENT, handleOpen);
    dialog.addEventListener("close", handleClose);

    // Fallback light-dismiss for browsers without native closedby support.
    let cleanupFallback: (() => void) | undefined;
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (event: PointerEvent) => {
        const card = dialog.querySelector(".resume-gate-card");
        const closeBtn = dialog.querySelector(".resume-gate-float-close");
        const inCard = card
          ? (() => {
              const r = card.getBoundingClientRect();
              return (
                event.clientX >= r.left &&
                event.clientX <= r.right &&
                event.clientY >= r.top &&
                event.clientY <= r.bottom
              );
            })()
          : false;
        const inClose = closeBtn
          ? (() => {
              const r = closeBtn.getBoundingClientRect();
              return (
                event.clientX >= r.left &&
                event.clientX <= r.right &&
                event.clientY >= r.top &&
                event.clientY <= r.bottom
              );
            })()
          : false;
        return !inCard && !inClose;
      };
      const onPointerDown = (event: PointerEvent) => {
        pressedOutside = isOutside(event);
      };
      const onPointerUp = (event: PointerEvent) => {
        if (pressedOutside && isOutside(event)) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
      cleanupFallback = () => {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      };
    }

    return () => {
      window.removeEventListener(OPEN_RESUME_GATE_EVENT, handleOpen);
      dialog.removeEventListener("close", handleClose);
      cleanupFallback?.();
      revokePdfUrl();
    };
  }, [resetDialogState, revokePdfUrl]);

  const handleCloseClick = () => {
    dialogRef.current?.close();
  };

  const handleDownloadPdf = () => {
    if (!pdfBlobUrlRef.current) return;
    const link = document.createElement("a");
    link.href = pdfBlobUrlRef.current;
    link.download = SITE_PROFILE.resumeFileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const candidate = password.normalize("NFC");

    if (!candidate) {
      setErrorMessage("Enter a password.");
      inputRef.current?.focus();
      return;
    }

    if (candidate.length > RESUME_PASSWORD_MAX_LENGTH) {
      setErrorMessage(
        `Password must be ${RESUME_PASSWORD_MAX_LENGTH} characters or fewer.`,
      );
      inputRef.current?.focus();
      return;
    }

    if (CLIENT_CONTROL_CHAR_RE.test(candidate)) {
      setErrorMessage("Password contains invalid characters.");
      inputRef.current?.focus();
      return;
    }

    setStatus("verifying");
    setErrorMessage("");

    try {
      const response = await fetch(SITE_PROFILE.resumeHref, {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: {
          "Content-Type": "application/json",
          [RESUME_GATE_HEADER_NAME]: RESUME_GATE_HEADER_VALUE,
        },
        body: JSON.stringify({ password: candidate }),
      });

      if (!response.ok) {
        let serverMessage = "Incorrect password. Please try again.";
        try {
          const errJson = (await response.json()) as { error?: unknown };
          if (typeof errJson.error === "string" && errJson.error.length > 0) {
            serverMessage = errJson.error;
          }
        } catch {
          // Keep generic fallback message.
        }
        setStatus("idle");
        setErrorMessage(serverMessage);
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }

      const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
      if (!contentType.includes("application/pdf")) {
        setStatus("idle");
        setErrorMessage("Unexpected response received. Please try again.");
        return;
      }

      const pdfBytes = await response.arrayBuffer();
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      revokePdfUrl();
      const blobUrl = URL.createObjectURL(blob);
      pdfBlobUrlRef.current = blobUrl;

      setPassword("");
      setShowPassword(false);
      setPdfUrl(blobUrl);
      setStatus("unlocked");
    } catch {
      setStatus("idle");
      setErrorMessage("Could not verify password. Please try again.");
      inputRef.current?.focus();
    }
  };

  const isBusy = status === "verifying";
  const isUnlocked = status === "unlocked" && Boolean(pdfUrl);

  return (
    <dialog
      ref={dialogRef}
      className={
        isUnlocked
          ? "resume-gate-dialog is-unlocked"
          : "resume-gate-dialog"
      }
      aria-labelledby={titleId}
      aria-describedby={descId}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      <div className="resume-gate-shell">
        <div className="resume-gate-card">
          {isUnlocked && pdfUrl ? (
            <div className="resume-viewer-shell">
              <div className="resume-viewer-bar">
                <div>
                  <h2 id={titleId} className="resume-gate-title">
                    Resume
                  </h2>
                  <p id={descId} className="resume-gate-lead">
                    {SITE_PROFILE.fullName}
                  </p>
                </div>
                <div className="resume-viewer-actions">
                  <a
                    href={pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="resume-gate-cancel"
                  >
                    Open Tab
                  </a>
                  <button
                    type="button"
                    className="resume-gate-submit"
                    onClick={handleDownloadPdf}
                  >
                    Download
                  </button>
                </div>
              </div>

              <div className="resume-pdf-frame-wrap">
                <iframe
                  src={pdfUrl}
                  title={`${SITE_PROFILE.fullName} Resume`}
                  className="resume-pdf-frame"
                />
              </div>
            </div>
          ) : (
            <>
              <div className="resume-gate-intro">
                <h2 id={titleId} className="resume-gate-title">
                  Resume
                </h2>
                <p id={descId} className="resume-gate-lead">
                  Enter password to view.
                </p>
              </div>

              <form
                className="resume-gate-form"
                method="post"
                action={SITE_PROFILE.resumeHref}
                onSubmit={handleSubmit}
                noValidate
              >
                <label htmlFor={inputId} className="visually-hidden">
                  Password
                </label>
                <div className="resume-gate-row">
                  <div className="resume-gate-input-wrap">
                    <input
                      ref={inputRef}
                      id={inputId}
                      name="password"
                      type={showPassword ? "text" : "password"}
                      className="resume-gate-input"
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        if (errorMessage) {
                          setErrorMessage("");
                        }
                      }}
                      placeholder="Password"
                      autoComplete="current-password"
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      enterKeyHint="go"
                      maxLength={RESUME_PASSWORD_MAX_LENGTH}
                      required
                      autoFocus
                      disabled={isBusy}
                      aria-invalid={errorMessage ? "true" : undefined}
                      aria-describedby={errorMessage ? errorId : undefined}
                    />
                    <button
                      type="button"
                      className="resume-gate-toggle"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword((prev) => !prev)}
                      disabled={isBusy}
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  <button
                    type="submit"
                    className="resume-gate-submit"
                    disabled={isBusy}
                  >
                    {isBusy ? "..." : "Unlock"}
                  </button>
                </div>

                {errorMessage ? (
                  <p
                    id={errorId}
                    className="resume-gate-feedback is-error"
                    role="alert"
                    aria-live="polite"
                  >
                    {errorMessage}
                  </p>
                ) : null}
              </form>

              <p className="resume-gate-note">
                Need the password? Email{" "}
                <a
                  href={`mailto:${SITE_PROFILE.email}?subject=Resume%20Password%20Request`}
                  className="resume-gate-email"
                >
                  {SITE_PROFILE.email}
                </a>
              </p>
            </>
          )}
        </div>

        <button
          type="button"
          className="story-close-btn resume-gate-float-close"
          aria-label="Close resume dialog"
          onClick={handleCloseClick}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <line x1="4" y1="4" x2="14" y2="14" />
            <line x1="14" y1="4" x2="4" y2="14" />
          </svg>
        </button>
      </div>
    </dialog>
  );
}
