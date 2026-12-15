import React, { useRef, useState } from "react";

type MarkProps = { logo: string; size?: number };

export function Mark({ logo, size = 64 }: MarkProps) {
  const fallback = React.useMemo(
    () => (logo ? "" : makeLogo(0, 0, 0, ["#3045ba", "#ffb82b"])),
    [logo],
  );
  return (
    <img
      src={logo || fallback}
      alt="Show logo"
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        objectFit: "contain",
        display: "block",
      }}
    />
  );
}

const icons = ["Pavilion", "Sunburst", "Arch", "Beacon"];
const shapes = ["Square", "Round", "Ticket"];
const fonts = ["Bold", "Clean", "Classic"];

export function makeLogo(
  icon: number,
  shape: number,
  font: number,
  colours: string[],
): string {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const teal = colours[0] || "#087e78";
  const gold = colours[1] || "#f4b942";
  ctx.fillStyle = teal;
  if (shape % 3 === 0) ctx.fillRect(0, 0, 512, 512);
  else if (shape % 3 === 1) {
    ctx.beginPath();
    ctx.arc(256, 256, 256, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(512, 0);
    ctx.lineTo(512, 380);
    ctx.lineTo(256, 512);
    ctx.lineTo(0, 380);
    ctx.closePath();
    ctx.fill();
  }
  ctx.save();
  ctx.translate(0, 12);
  ctx.fillStyle = "#fffdf5";
  ctx.strokeStyle = "#fffdf5";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.lineWidth = 25;

  // The default is a crisp, architectural pavilion silhouette, built from simple bold planes.
  if (icon % 4 === 0) {
    ctx.beginPath();
    ctx.moveTo(86, 211);
    ctx.lineTo(256, 89);
    ctx.lineTo(426, 211);
    ctx.lineTo(389, 238);
    ctx.lineTo(256, 144);
    ctx.lineTo(123, 238);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(111, 248, 42, 142);
    ctx.fillRect(230, 248, 52, 142);
    ctx.fillRect(359, 248, 42, 142);
    ctx.fillRect(92, 391, 328, 28);
    ctx.fillStyle = gold;
    ctx.fillRect(160, 258, 65, 132);
    ctx.fillRect(287, 258, 65, 132);
  } else if (icon % 4 === 1) {
    ctx.beginPath();
    ctx.arc(256, 244, 117, Math.PI, 0);
    ctx.lineTo(373, 380);
    ctx.lineTo(139, 380);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const a = Math.PI + (Math.PI * i) / 7;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * 137, 244 + Math.sin(a) * 137);
      ctx.lineTo(256 + Math.cos(a) * 186, 244 + Math.sin(a) * 186);
      ctx.stroke();
    }
    ctx.fillStyle = gold;
    ctx.fillRect(232, 286, 48, 94);
  } else if (icon % 4 === 2) {
    ctx.beginPath();
    ctx.moveTo(126, 398);
    ctx.lineTo(126, 246);
    ctx.arc(256, 246, 130, Math.PI, 0);
    ctx.lineTo(386, 398);
    ctx.stroke();
    ctx.fillStyle = gold;
    ctx.fillRect(229, 255, 54, 143);
  } else {
    ctx.beginPath();
    ctx.moveTo(256, 82);
    ctx.lineTo(371, 194);
    ctx.lineTo(310, 371);
    ctx.lineTo(202, 371);
    ctx.lineTo(141, 194);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(256, 135);
    ctx.lineTo(307, 200);
    ctx.lineTo(256, 269);
    ctx.lineTo(205, 200);
    ctx.closePath();
    ctx.fill();
  }
  // Tiny maker variations keep each preset distinct without relying on lettering.
  if (font % 3 === 1) {
    ctx.fillStyle = gold;
    ctx.fillRect(84, 435, 344, 12);
  }
  if (font % 3 === 2) {
    ctx.fillStyle = "#fffdf5";
    ctx.fillRect(105, 441, 302, 7);
  }
  ctx.restore();
  return canvas.toDataURL("image/png");
}

type LogoEditorProps = {
  logo: string;
  change: (url: string) => void;
  colours: string[];
};

export function LogoEditor({ logo, change, colours }: LogoEditorProps) {
  const [letters, setLetters] = useState("");
  const [icon, setIcon] = useState(0);
  const [shape, setShape] = useState(0);
  const [font, setFont] = useState(0);
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const ink = "#26332f";
  const button: React.CSSProperties = {
    border: "1px solid #c9d0c9",
    borderRadius: 4,
    background: "#fffdf7",
    color: ink,
    padding: "7px 9px",
    font: "inherit",
    fontSize: 12,
    cursor: "pointer",
  };
  const label: React.CSSProperties = {
    display: "grid",
    gap: 4,
    color: ink,
    fontSize: 11,
    fontWeight: 650,
  };

  const update = (nextIcon: number, nextShape: number, nextFont: number) => {
    setIcon(nextIcon);
    setShape(nextShape);
    setFont(nextFont);
    const mark = makeLogo(nextIcon, nextShape, nextFont, colours);
    if (!letters.trim()) {
      change(mark);
      return;
    }
    const image = new Image();
    image.onload = () => {
      const c = document.createElement("canvas");
      c.width = c.height = 512;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(image, 0, 0, 512, 512);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.font = ["900 48px Arial", "44px Arial", "bold 46px Georgia"][
        nextFont
      ];
      ctx.fillText(letters.toUpperCase(), 256, 494, 300);
      change(c.toDataURL("image/png"));
    };
    image.src = mark;
  };

  const upload = async (file?: File) => {
    setError("");
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("Choose an image under 2 MB.");
      return;
    }
    const type = file.type.toLowerCase();
    const name = file.name.toLowerCase();
    const isSvg = type === "image/svg+xml" || name.endsWith(".svg");
    const isRaster =
      ["image/png", "image/jpeg", "image/webp"].includes(type) ||
      /\.(png|jpe?g|webp)$/.test(name);
    if (!isSvg && !isRaster) {
      setError("Use PNG, JPG, WebP or SVG.");
      return;
    }

    let source: Blob = file;
    if (isSvg) {
      const text = await file.text();
      const doc = new DOMParser().parseFromString(text, "image/svg+xml");
      if (
        doc.querySelector(
          "parsererror, script, foreignObject, iframe, object, embed",
        )
      ) {
        setError("This SVG contains unsupported content.");
        return;
      }
      const svg = doc.documentElement;
      if (svg.localName !== "svg") {
        setError("That SVG could not be read.");
        return;
      }
      for (const node of Array.from(doc.querySelectorAll("*"))) {
        for (const attr of Array.from(node.attributes)) {
          const key = attr.name.toLowerCase();
          const val = attr.value.trim();
          if (
            key.startsWith("on") ||
            ((key === "href" || key.endsWith(":href")) &&
              !val.startsWith("#")) ||
            /url\s*\(\s*['"]?(?:https?:|\/\/|data:)/i.test(val)
          )
            node.removeAttribute(attr.name);
        }
      }
      svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      source = new Blob([new XMLSerializer().serializeToString(svg)], {
        type: "image/svg+xml",
      });
    }
    const url = URL.createObjectURL(source);
    try {
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 512;
        canvas.height = 512;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setError("Could not process that image.");
          URL.revokeObjectURL(url);
          return;
        }
        ctx.clearRect(0, 0, 512, 512);
        const scale = Math.min(512 / image.width, 512 / image.height);
        const width = image.width * scale;
        const height = image.height * scale;
        ctx.drawImage(
          image,
          (512 - width) / 2,
          (512 - height) / 2,
          width,
          height,
        );
        change(canvas.toDataURL("image/png"));
        URL.revokeObjectURL(url);
      };
      image.onerror = () => {
        setError("Could not read that image.");
        URL.revokeObjectURL(url);
      };
      image.src = url;
    } catch {
      URL.revokeObjectURL(url);
      setError("Could not process that image.");
    }
  };

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(76px, 104px) minmax(0, 1fr)",
        gap: 12,
        alignItems: "start",
        color: ink,
        fontFamily: "inherit",
        minWidth: 0,
      }}
    >
      <div
        style={{
          background: "#f2f0e8",
          border: "1px solid #d7d6cc",
          padding: 8,
          display: "grid",
          placeItems: "center",
          minHeight: 90,
        }}
      >
        {logo ? (
          <Mark logo={logo} size={76} />
        ) : (
          <span style={{ fontSize: 11 }}>Logo preview</span>
        )}
      </div>
      <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {[
            ["Mark", icons, icon],
            ["Shape", shapes, shape],
            ["Style", fonts, font],
          ].map(([title, values, selected]: any) => (
            <label key={title} style={label}>
              {title}
              <select
                value={selected}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  update(
                    title === "Mark" ? v : icon,
                    title === "Shape" ? v : shape,
                    title === "Style" ? v : font,
                  );
                }}
                style={{ ...button, maxWidth: 110 }}
              >
                {(values as string[]).map((value, index) => (
                  <option value={index} key={value}>
                    {value}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          <input
            aria-label="Show initials"
            placeholder="Initials"
            maxLength={6}
            style={{ width: 90, margin: 0, fontSize: 12 }}
            value={letters}
            onChange={(e) => setLetters(e.target.value)}
          />
          <button
            type="button"
            style={button}
            onClick={() => update(icon, shape, font)}
          >
            Make logo
          </button>
          <button
            type="button"
            style={button}
            onClick={() => input.current?.click()}
          >
            Upload logo
          </button>
          <input
            ref={input}
            aria-label="Show logo file"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml,.png,.jpg,.jpeg,.webp,.svg"
            onChange={(e) => {
              void upload(e.currentTarget.files?.[0]);
              e.currentTarget.value = "";
            }}
            style={{ display: "none" }}
          />
        </div>
        <span style={{ fontSize: 11, lineHeight: 1.4, color: "#56615a" }}>
          PNG, JPG, WebP or SVG · up to 2 MB
        </span>
        {error && (
          <span role="alert" style={{ color: "#9a3127", fontSize: 11 }}>
            {error}
          </span>
        )}
      </div>
    </div>
  );
}
