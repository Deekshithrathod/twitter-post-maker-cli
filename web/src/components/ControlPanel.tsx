/**
 * Schema-driven control panel. One component renders the controls for ANY
 * template by switching on the field-type vocabulary — adding a template needs
 * zero UI changes. This is the projection of the schema described in phase 3.
 */
import type {
  Field,
  GradientValue,
  OneOfValue,
  ParamValue,
  Params,
} from "@shared/types";

interface Props {
  fields: Field[];
  values: Params;
  onChange: (key: string, value: ParamValue) => void;
}

export function ControlPanel({ fields, values, onChange }: Props) {
  return (
    <div className="controls">
      {fields.map((field) => (
        <FieldControl
          key={field.key}
          field={field}
          value={values[field.key]}
          onChange={(v) => onChange(field.key, v)}
        />
      ))}
    </div>
  );
}

interface FieldProps {
  field: Field;
  value: ParamValue | undefined;
  onChange: (value: ParamValue) => void;
}

function FieldControl({ field, value, onChange }: FieldProps) {
  switch (field.type) {
    case "color":
      return (
        <Row label={field.label}>
          <ColorInput
            value={(value as string) ?? field.default}
            onChange={onChange}
          />
        </Row>
      );

    case "boolean":
      return (
        <Row label={field.label} inline>
          <input
            type="checkbox"
            checked={value === undefined ? field.default : Boolean(value)}
            onChange={(e) => onChange(e.target.checked)}
          />
        </Row>
      );

    case "number":
      return (
        <Row label={`${field.label} (${value ?? field.default}${field.unit ?? ""})`}>
          <input
            type="range"
            min={field.min}
            max={field.max}
            step={field.step ?? 1}
            value={Number(value ?? field.default)}
            onChange={(e) => onChange(Number(e.target.value))}
          />
        </Row>
      );

    case "text":
      return (
        <Row label={field.label}>
          <input
            type="text"
            maxLength={field.maxLength}
            placeholder={field.bindMeta ? `(auto from ${field.bindMeta})` : ""}
            value={(value as string) ?? ""}
            onChange={(e) => onChange(e.target.value)}
          />
        </Row>
      );

    case "select":
      return (
        <Row label={field.label}>
          <select
            value={(value as string) ?? field.default}
            onChange={(e) => onChange(e.target.value)}
          >
            {field.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Row>
      );

    case "asset":
      return (
        <Row label={field.label}>
          <AssetInput value={(value as string) ?? null} onChange={onChange} />
        </Row>
      );

    case "gradient":
      return (
        <GradientControl
          label={field.label}
          value={(value as GradientValue) ?? field.default}
          onChange={onChange}
        />
      );

    case "oneof":
      return (
        <OneOfControl
          field={field}
          value={value as OneOfValue | undefined}
          onChange={onChange}
        />
      );
  }
}

function ColorInput({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <span className="color-input">
      <input
        type="color"
        value={toHex(value)}
        onChange={(e) => onChange(e.target.value)}
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </span>
  );
}

function GradientControl({
  label,
  value,
  onChange,
}: {
  label: string;
  value: GradientValue;
  onChange: (v: GradientValue) => void;
}) {
  return (
    <div className="group">
      <div className="group-title">{label}</div>
      <Row label="From">
        <ColorInput value={value.from} onChange={(from) => onChange({ ...value, from })} />
      </Row>
      <Row label="To">
        <ColorInput value={value.to} onChange={(to) => onChange({ ...value, to })} />
      </Row>
      <Row label={`Angle (${value.angle}deg)`}>
        <input
          type="range"
          min={0}
          max={360}
          value={value.angle}
          onChange={(e) => onChange({ ...value, angle: Number(e.target.value) })}
        />
      </Row>
    </div>
  );
}

function OneOfControl({
  field,
  value,
  onChange,
}: {
  field: Extract<Field, { type: "oneof" }>;
  value: OneOfValue | undefined;
  onChange: (v: OneOfValue) => void;
}) {
  const variants = Object.keys(field.variants);
  const active = value?.variant ?? field.default;
  const nested = field.variants[active];
  const current = value?.values ?? {};

  const setVariant = (variant: string) =>
    onChange({ variant, values: {} });

  const setNested = (key: string, v: ParamValue) =>
    onChange({ variant: active, values: { ...current, [key]: v } });

  return (
    <div className="group">
      <div className="group-title">{field.label}</div>
      <div className="segmented">
        {variants.map((v) => (
          <button
            key={v}
            className={v === active ? "active" : ""}
            onClick={() => setVariant(v)}
            type="button"
          >
            {v}
          </button>
        ))}
      </div>
      {nested.map((sub) => (
        <FieldControl
          key={sub.key}
          field={sub}
          value={current[sub.key]}
          onChange={(v) => setNested(sub.key, v)}
        />
      ))}
    </div>
  );
}

function AssetInput({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (v: ParamValue) => void;
}) {
  const onFile = (file: File | undefined) => {
    if (!file) {
      onChange(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result as string);
    reader.readAsDataURL(file);
  };
  return (
    <span className="asset-input">
      <input
        type="file"
        accept="image/*"
        onChange={(e) => onFile(e.target.files?.[0])}
      />
      {value && (
        <button type="button" onClick={() => onChange(null)}>
          clear
        </button>
      )}
    </span>
  );
}

function Row({
  label,
  inline,
  children,
}: {
  label: string;
  inline?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className={inline ? "row row--inline" : "row"}>
      <span className="row-label">{label}</span>
      {children}
    </label>
  );
}

/** <input type=color> only accepts 6-digit hex; coerce others to a safe value. */
function toHex(value: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#000000";
}
