"use client";

import { FormEvent, useState } from "react";
import { site } from "@/content/site";
import { useLocale } from "@/ui/locale";
import { Field, Status, TextInput } from "@/ui/primitives";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ContactPage() {
  const { t, language } = useLocale();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const submit = (event: FormEvent) => {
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
    setSent(true);
    setName("");
    setEmail("");
    setMessage("");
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
      <form className="card stack contact-form" onSubmit={submit} noValidate>
        <Field label={t("contactName")}>
          <TextInput
            data-testid="contact-name"
            name="name"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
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
          />
        </Field>
        <Field label={t("contactMessage")}>
          <textarea
            data-testid="contact-message"
            name="message"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
        </Field>
        <button data-testid="contact-submit" type="submit">
          {t("contactSend")}
        </button>
        {error ? (
          <Status kind="error" testId="contact-error">
            {error}
          </Status>
        ) : null}
        {sent ? (
          <Status kind="ok" testId="contact-sent">
            {t("contactSent")}
          </Status>
        ) : null}
      </form>
    </section>
  );
}
