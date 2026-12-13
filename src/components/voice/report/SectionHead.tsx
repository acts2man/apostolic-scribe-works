interface Props {
  eyebrow?: string;
  description?: string;
}

/** A section's label and the line under it, inside the voice report. */
export default function SectionHead({ eyebrow, description }: Props) {
  return (
    <div className="mx-rsec-h">
      {eyebrow && <p className="mx-eyebrow">{eyebrow}</p>}
      {description && <p className="mx-lede">{description}</p>}
    </div>
  );
}
