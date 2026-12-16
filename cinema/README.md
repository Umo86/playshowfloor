# Opening film

The level-camera welcome uses an original Three.js stage with illustrated textures from the Show Floor menu, shaped face geometry, audio-driven jaw motion and original procedural music. The two synthetic voices use Kokoro af_heart and am_michael. The rendered delivery file lives in src/sunset/opening.mp4.

On Windows with Chrome and Node 24, install root dependencies and run these commands from the repository root. The first voice pass downloads the Kokoro model. Do not commit the model, raw sound or frame cache.

```powershell
npm ci --prefix cinema
node cinema/v.mjs
node cinema/mix.mjs
node cinema/render.mjs --full
& 'cinema/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe' -loglevel error -y -framerate 24 -i cinema/frames/%d.jpg -f f32le -ar 24000 -ac 1 -i cinema/mix.raw -c:v libx264 -preset veryfast -crf 15 -pix_fmt yuv420p -threads 5 -c:a aac -ar 48000 -b:a 160k -movflags +faststart src/sunset/opening.mp4
```

## Opening day film

For the extended cut, substitute speak.mjs, mix2.mjs, render2.mjs, cut2, mix2.raw and opening-day.mp4 in the commands above. Keep the short version as an archive.
