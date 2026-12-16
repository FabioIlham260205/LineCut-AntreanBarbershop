import { useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import styles from "./QueueLookupForm.module.css";

interface QueueLookupFormProps {
  initialValue?: string;
  onSubmit: (code: string) => void;
}

export function QueueLookupForm({ initialValue = "", onSubmit }: QueueLookupFormProps) {
  const [value, setValue] = useState(initialValue);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const normalized = value.trim().toUpperCase();
    if (!normalized) return;
    onSubmit(normalized);
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <Input
        label="Kode booking"
        placeholder="LC-XXXXX"
        value={value}
        onChange={(event) => setValue(event.target.value.toUpperCase())}
        autoComplete="off"
        spellCheck={false}
        hint="Kode ada di halaman detail booking. Coba LC-DEMO1 di mode mock."
      />
      <Button type="submit" variant="secondary" className={styles.button}>
        Cek antrean
      </Button>
    </form>
  );
}
