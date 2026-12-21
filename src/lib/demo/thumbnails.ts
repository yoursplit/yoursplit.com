// Run import('/src/lib/demo/thumbnails.ts') in a local dev page, then put both downloads in src/lib/assets.
// Render a contact sheet once so even a long routine needs only one image and no WebGL contexts.
import { classic } from '../character.ts';
import { createViewer } from './render.ts';
import { exercises } from '../exercises.ts';

const columns = 12;
const size = 112;
const poses = [...exercises, 'rest'] as const;
const sheet = document.createElement('canvas');
sheet.width = columns * size;
sheet.height = Math.ceil(poses.length / columns) * size;
const context = sheet.getContext('2d')!;

for (const [i, name] of poses.entries()) {
	const canvas = document.createElement('canvas');
	canvas.style.cssText = `position:fixed;left:-500px;width:${size}px;height:${size}px`;
	canvas.dataset.accent = classic.accent;
	document.body.append(canvas);
	const viewer = createViewer(canvas, name, classic);
	try {
		const time = /Run|Walking|Jogging|Sprint|Squat|Raise|Lunge|Curl|Jump/.test(name) ? 0.35 : 0.18;
		const angle = /Bench|Incline|Walking|Run|Jogging|Sprint|Cycling/.test(name) ? -1.15 :
			/Curl|Lateral Raise|Lat Pulldown|Overhead|Jumping Jacks/.test(name) ? -0.5 : -0.84;
		viewer.draw(time, angle);
		context.drawImage(canvas, i % columns * size, Math.floor(i / columns) * size, size, size);
	} finally {
		viewer.dispose();
		canvas.remove();
	}
}

function download(file: string, url: string) {
	const link = document.createElement('a');
	link.download = file;
	link.href = url;
	link.click();
}

download('exercises.png', sheet.toDataURL());
download('exercises.json', 'data:application/json,' + encodeURIComponent(JSON.stringify({ columns, poses }, null, '\t') + '\n'));
