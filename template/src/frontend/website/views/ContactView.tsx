"use client";

import { FormEvent, useEffect, useState } from "react";
import { site } from "@/frontend/website/content/site";
import { useLocale } from "@/frontend/providers/LocaleProvider";
import { Field, Status, TextInput } from "@/frontend/components/ui";
import { feedbackMessage } from "@/frontend/lib/errors";
import { fetchContactConfig, submitContact } from "../api/contact.api";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ContactView() {
  const { t, language } = useLocale();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    void fetchContactConfig()
      .then((config) => setEnabled(config.enabled))
      .catch(() => setEnabled(false));
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSent(false);
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError(t("contactRequired"));
      return;
    }
    if (!emailPattern.test(email.trim())) {
      setError(t("contactInvalidEmail"));
      return;
    }
    setError("");
    setPending(true);
    try {
      const result = await submitContact({
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
      });
      if (!result.delivered) {
        setError(t("contactFailed"));
        return;
      }
      setSent(true);
      setName("");
      setEmail("");
      setMessage("");
    } catch (caught) {
      setError(feedbackMessage(caught, t, "contactFailed"));
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="stack">
      <h1>{t("contact")}</h1>
      <p>{t("contactLead")}</p>
      <dl className="card stack">
        <div>
          <dt>{t("contact")}</dt>
          <dd className="ltr-isolate">{site.contact.phone}</dd>
        </div>
        <div>
          <dt>{t("contactEmail")}</dt>
          <dd>
            <a className="ltr-isolate" href={"mailto:" + site.contact.email}>
              {site.contact.email}
            </a>
          </dd>
        </div>
        <div>
          <dt>{t("about")}</dt>
          <dd>{site.contact.address[language]}</dd>
        </div>
      </dl>
      {enabled ? (
        <form className="card stack contact-form" onSubmit={submit} noValidate>
          <Field label={t("contactName")}>
            <TextInput
              data-testid="contact-name"
              name="name"
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "contact-error" : undefined}
            />
          </Field>
          <Field label={t("contactEmail")}>
            <TextInput
              data-testid="contact-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "contact-error" : undefined}
            />
          </Field>
          <Field label={t("contactMessage")}>
            <textarea
              data-testid="contact-message"
              name="message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "contact-error" : undefined}
            />
          </Field>
          <button data-testid="contact-submit" disabled={pending} type="submit">
            {t("contactSend")}
          </button>
          {error ? (
            <Status kind="error" testId="contact-error">
              <span id="contact-error">{error}</span>
            </Status>
          ) : null}
          {sent ? (
            <Status kind="ok" testId="contact-sent">
              {t("contactSent")}
            </Status>
          ) : null}
        </form>
      ) : (
        <Status kind="empty" testId="contact-disabled">
          {t("contactDisabled")}
        </Status>
      )}
    </section>
  );
}
