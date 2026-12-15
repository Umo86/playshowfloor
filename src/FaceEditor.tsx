import React, { useState, useEffect, useRef } from "react";
import "./face.css";

export function FaceCrop({
  source,
  onChange,
}: {
  source: string;
  onChange: (s: string) => void;
}) {
  const [image, setImage] = useState<HTMLImageElement>();
  const [zoom, scale] = useState(1.15),
    [x, pan] = useState(0),
    [y, lift] = useState(0);
  const [error, say] = useState("");
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const photo = new Image();
    photo.onload = () => {
      if (photo.naturalWidth * photo.naturalHeight > 25000000) {
        say("Choose a photo under 25 megapixels.");
        return;
      }
      setImage(photo);
    };
    photo.onerror = () =>
      say("We couldn't read that photo. Try a JPG, PNG or WebP.");
    photo.src = source;
    return () => {
      photo.onload = null;
      photo.onerror = null;
    };
  }, [source]);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!image || !canvas || !ctx) return;
    const w = image.naturalWidth,
      h = image.naturalHeight,
      side = Math.min(w, h) / zoom;
    ctx.fillStyle = "#ffebd6";
    ctx.fillRect(0, 0, 256, 256);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      image,
      ((w - side) * (1 + x / 100)) / 2,
      ((h - side) * (1 + y / 100)) / 2,
      side,
      side,
      0,
      0,
      256,
      256,
    );
    onChange(canvas.toDataURL("image/jpeg", 0.89));
  }, [image, x, y, zoom, onChange]);
  return (
    <div className="faceCrop">
      <canvas
        width="256"
        height="256"
        ref={ref}
        aria-label="Face crop preview"
      />
      <div>
        <b>Frame the face</b>
        <small>
          Include the hair and chin. Centre the eyes just above halfway.
        </small>
        {error ? (
          <p role="alert">{error}</p>
        ) : (
          <>
            <label>
              Zoom
              <input
                type="range"
                min={1}
                max={4}
                step={0.01}
                value={zoom}
                onChange={(e) => scale(+e.target.value)}
              />
            </label>
            <label>
              Across
              <input
                type="range"
                min={-100}
                max={100}
                value={x}
                onChange={(e) => pan(+e.target.value)}
              />
            </label>
            <label>
              Height
              <input
                type="range"
                min={-100}
                max={100}
                value={y}
                onChange={(e) => lift(+e.target.value)}
              />
            </label>
          </>
        )}
      </div>
    </div>
  );
}

export function PersonalFace({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [source, setSource] = useState(""),
    [error, say] = useState("");
  const reader = useRef<FileReader | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => () => reader.current?.abort(), []);
  function choose(file?: File) {
    if (!file) return;
    reader.current?.abort();
    say("");
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      say("Choose a JPG, PNG or WebP up to 5 MB.");
      return;
    }
    const load = (reader.current = new FileReader());
    load.onerror = () => say("Couldn’t read that file.");
    load.onload = () => setSource(String(load.result));
    load.readAsDataURL(file);
  }
  return (
    <div className="faceUpload">
      <div>
        <input
          hidden
          ref={input}
          aria-label="Character photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            choose(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <button type="button" onClick={() => input.current?.click()}>
          {value ? "Change photo" : "Use a face photo"}
        </button>
        {(value || source) && (
          <button
            type="button"
            onClick={() => {
              reader.current?.abort();
              setSource("");
              onChange("");
              say("");
            }}
          >
            Remove photo
          </button>
        )}
      </div>
      {(value || source) && (
        <small>
          Only use a photo you have permission to use. The crop stays in this
          game and exported saves.
        </small>
      )}
      {error && <p role="alert">{error}</p>}
      {source && <FaceCrop key={source} source={source} onChange={onChange} />}
    </div>
  );
}
