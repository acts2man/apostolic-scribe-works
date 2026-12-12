interface Props {
  eyebrow: string;
  description?: string;
}

/** Section label with a gold hairline running off to the right. */
export default function SectionHead({ eyebrow, description }: Props) {
  return (
    <div className="mos-vir-head">
      <div className="mos-vir-head-text">
        <p className="mos-eyebrow">{eyebrow}</p>
        {description && <p>{description}</p>}
      </div>
      <span className="mos-vir-head-rule" />
    </div>
  );
}
