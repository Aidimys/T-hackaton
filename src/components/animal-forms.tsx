"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Fundraiser } from "@/lib/types";

type Shelter = { id: number; name: string };

function errorText(payload: unknown, fallback: string) {
  if (payload && typeof payload === "object" && "error" in payload) {
    const error = payload.error;
    if (typeof error === "string") return error;
  }
  return fallback;
}

export function AddAnimalForm({ shelters }: { shelters: Shelter[] }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = event.currentTarget;
    const values = new FormData(form);
    const payload = {
      name: values.get("name"),
      species: values.get("species"),
      sex: values.get("sex"),
      ageMonths: values.get("ageMonths") || null,
      location: values.get("location"),
      description: values.get("description"),
      shelterId: values.get("shelterId") || null,
      fundraiserTitle: values.get("fundraiserTitle"),
      goalAmount: values.get("goalAmount"),
      photoPath: values.get("photoPath"),
    };

    try {
      const response = await fetch("/api/animals", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": String(values.get("adminToken") ?? ""),
        },
        body: JSON.stringify(payload),
      });
      const result: unknown = await response.json();
      if (!response.ok) throw new Error(errorText(result, "Не удалось сохранить питомца."));
      form.reset();
      setMessage("Питомец добавлен в каталог.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не удалось сохранить питомца.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="stack-form" onSubmit={submit}>
      <div className="form-grid">
        <label>Имя питомца<input autoComplete="off" maxLength={100} name="name" required /></label>
        <label>Вид
          <select defaultValue="собака" name="species">
            <option value="собака">Собака</option>
            <option value="кошка">Кошка</option>
            <option value="другое">Другое</option>
          </select>
        </label>
        <label>Пол
          <select defaultValue="неизвестно" name="sex">
            <option value="неизвестно">Неизвестен</option>
            <option value="м">Мальчик</option>
            <option value="ж">Девочка</option>
          </select>
        </label>
        <label>Возраст, месяцев<input min="0" max="1200" name="ageMonths" type="number" /></label>
        <label>Город<input maxLength={120} name="location" /></label>
        <label>Приют
          <select defaultValue="" name="shelterId">
            <option value="">Не указан</option>
            {shelters.map((shelter) => (
              <option key={shelter.id} value={shelter.id}>{shelter.name}</option>
            ))}
          </select>
        </label>
      </div>
      <label>Коротко о питомце<textarea maxLength={4000} name="description" required rows={4} /></label>
      <div className="form-grid">
        <label>Название сбора<input maxLength={160} name="fundraiserTitle" placeholder="Например, лечение и восстановление" /></label>
        <label>Цель сбора, BYN<input defaultValue="0" min="0" name="goalAmount" step="0.01" type="number" /></label>
      </div>
      <label>Путь к фото в Supabase Storage<input maxLength={500} name="photoPath" placeholder="например, pets/animal-1.jpg" /></label>
      <label>Код администратора<input autoComplete="off" name="adminToken" required type="password" /></label>
      <div className="form-actions">
        <button className="button button-dark" disabled={busy} type="submit">
          {busy ? "Сохраняем…" : "Добавить питомца"}
        </button>
        <p aria-live="polite" className="form-feedback">{message}</p>
      </div>
    </form>
  );
}

export function DonationForm({
  animalId,
  fundraisers,
}: {
  animalId: number;
  fundraisers: Fundraiser[];
}) {
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [maximum, setMaximum] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setMaximum(null);
    const values = new FormData(event.currentTarget);
    try {
      const response = await fetch(`/api/animals/${animalId}/donate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fundraiserId: values.get("fundraiserId"),
          amount,
          donorName: values.get("donorName"),
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        const detail = result && typeof result === "object" ? result : {};
        if ("maxAvailable" in detail && typeof detail.maxAvailable === "number") {
          setMaximum(detail.maxAvailable);
        }
        throw new Error(errorText(result, "Не удалось принять пожертвование."));
      }
      setAmount("");
      setMessage("Спасибо! Пожертвование добавлено в сбор.");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не удалось принять пожертвование.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="stack-form donation-form" onSubmit={submit}>
      <label>Направление помощи
        <select name="fundraiserId">
          {fundraisers.map((fundraiser) => (
            <option key={fundraiser.id} value={fundraiser.id}>
              {fundraiser.title}
            </option>
          ))}
        </select>
      </label>
      <label>Сумма, BYN
        <input
          min="0.01"
          max="9999999999.99"
          name="amount"
          onChange={(event) => setAmount(event.target.value)}
          required
          step="0.01"
          type="number"
          value={amount}
        />
      </label>
      <div className="amount-presets" aria-label="Быстрый выбор суммы">
        {[10, 25, 50].map((value) => (
          <button key={value} onClick={() => setAmount(String(value))} type="button">
            {value} BYN
          </button>
        ))}
      </div>
      <label>Ваше имя <span className="optional-label">необязательно</span>
        <input autoComplete="name" maxLength={100} name="donorName" />
      </label>
      <button className="button button-yellow" disabled={busy} type="submit">
        {busy ? "Отправляем…" : "Поддержать питомца"}
      </button>
      {maximum !== null && maximum > 0 && (
        <button
          className="limit-button"
          onClick={() => setAmount(maximum.toFixed(2))}
          type="button"
        >
          Установить оставшиеся {maximum.toFixed(2)} BYN
        </button>
      )}
      <p aria-live="polite" className="form-feedback">{message}</p>
      <p className="form-note">Оплата не списывается: пожертвование записывается как демонстрационное.</p>
    </form>
  );
}

export function AdoptionForm({ animalId }: { animalId: number }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const form = event.currentTarget;
    const values = new FormData(form);
    try {
      const response = await fetch(`/api/animals/${animalId}/adopt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.get("name"),
          contactType: values.get("contactType"),
          contact: values.get("contact"),
          message: values.get("message"),
        }),
      });
      const result: unknown = await response.json();
      if (!response.ok) throw new Error(errorText(result, "Не удалось отправить заявку."));
      form.reset();
      setMessage("Заявка отправлена. Приют свяжется с вами.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не удалось отправить заявку.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="stack-form" onSubmit={submit}>
      <label>Как к вам обращаться?<input autoComplete="name" maxLength={120} name="name" required /></label>
      <div className="form-grid contact-fields">
        <label>Связаться по
          <select name="contactType">
            <option value="phone">Телефону</option>
            <option value="email">Почте</option>
          </select>
        </label>
        <label>Телефон или почта<input autoComplete="email" maxLength={254} name="contact" required /></label>
      </div>
      <label>Сообщение <span className="optional-label">необязательно</span>
        <textarea maxLength={2000} name="message" rows={3} />
      </label>
      <button className="button button-dark" disabled={busy} type="submit">
        {busy ? "Отправляем…" : "Оставить заявку"}
      </button>
      <p aria-live="polite" className="form-feedback">{message}</p>
    </form>
  );
}
