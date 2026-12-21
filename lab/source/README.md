# Robotics lab

This Three.js scene provides the interactive portfolio models, joint controls, assembly separation and blueprint view.
The models are conceptual illustrations. Replace the procedural geometry with exported CAD meshes when available.

Run `npm install` and `npm run dev`, then open `/scene.html` to work on the scene.
Run `npm run build` to generate `scene-dist`. Copy its contents into the parent `lab` directory for deployment.

The parent portfolio sends scroll progress to the scene through same-origin messages.
