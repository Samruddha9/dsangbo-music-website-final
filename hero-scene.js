import * as THREE from './vendor/three/0.187.0/three.module.js';

const hero = document.querySelector('#header');
const canvas = hero?.querySelector('.hero-canvas');

if (!(hero instanceof HTMLElement) || !(canvas instanceof HTMLCanvasElement)) {
  console.warn('[Hero scene] Canvas is unavailable; keeping the CSS Hero.');
} else {
  let renderer;
  const contextAttributes = {
    alpha: true,
    antialias: false,
    powerPreference: 'low-power'
  };

  try {
    const context = canvas.getContext('webgl2', contextAttributes);
    if (context) {
      renderer = new THREE.WebGLRenderer({
        canvas,
        context,
        ...contextAttributes
      });
    } else {
      console.warn('[Hero scene] WebGL is unavailable; keeping the CSS Hero.');
    }
  } catch (error) {
    console.warn('[Hero scene] WebGL is unavailable; keeping the CSS Hero.', error);
  }

  if (renderer) {
    canvas.style.zIndex = '1';

    const scene = new THREE.Scene();
    scene.background = null;

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.z = 10;
    renderer.setClearColor(0x141414, 0);

    const DESKTOP_PARTICLE_COUNT = 340;
    const MOBILE_PARTICLE_COUNT = 135;
    const particleCount = DESKTOP_PARTICLE_COUNT;
    const mobileViewport = window.matchMedia('(max-width: 520px)');
    const heroIntroMobileViewport = window.matchMedia('(max-width: 820px)');
    const positions = new Float32Array(particleCount * 3);
    const basePositions = new Float32Array(particleCount * 3);
    const pointerOffsets = new Float32Array(particleCount * 2);
    const halfHeights = new Float32Array(particleCount);
    const normalizedPositions = new Float32Array(particleCount * 2);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    const sizeVariations = new Float32Array(particleCount);
    const opacities = new Float32Array(particleCount);
    const phases = new Float32Array(particleCount);
    const speeds = new Float32Array(particleCount);
    const speedVariations = new Float32Array(particleCount);
    const horizontalDrifts = new Float32Array(particleCount);
    const verticalDrifts = new Float32Array(particleCount);
    const depthDrifts = new Float32Array(particleCount);
    let portraitImage;
    let portraitMaskTexture = new THREE.DataTexture(
      new Uint8Array([0]),
      1,
      1,
      THREE.RedFormat,
      THREE.UnsignedByteType
    );
    portraitMaskTexture.magFilter = THREE.LinearFilter;
    portraitMaskTexture.minFilter = THREE.LinearFilter;
    portraitMaskTexture.generateMipmaps = false;
    portraitMaskTexture.needsUpdate = true;
    const palette = [
      new THREE.Color(0xC5A875),
      new THREE.Color(0xDDC69E),
      new THREE.Color(0xA88B5C)
    ];
    for (let index = 0; index < particleCount; index += 1) {
      const offset = index * 3;
      const paletteRoll = Math.random();
      const color = palette[paletteRoll < 0.68 ? 0 : paletteRoll < 0.88 ? 1 : 2];

      normalizedPositions[index * 2] = Math.random();
      normalizedPositions[index * 2 + 1] = Math.random();
      basePositions[offset + 2] = Math.random() * 3.4 - 1.6;
      color.toArray(colors, offset);
      sizeVariations[index] = Math.random();
      opacities[index] = 0.28 + Math.random() * 0.28;
      phases[index] = Math.random() * Math.PI * 2;
      speedVariations[index] = Math.random();
      horizontalDrifts[index] = 0.006 + Math.random() * 0.012;
      verticalDrifts[index] = 0.008 + Math.random() * 0.014;
      depthDrifts[index] = 0.035 + Math.random() * 0.07;
    }

    const particleGeometry = new THREE.BufferGeometry();
    const positionAttribute = new THREE.BufferAttribute(positions, 3)
      .setUsage(THREE.DynamicDrawUsage);
    const sizeAttribute = new THREE.BufferAttribute(sizes, 1);
    particleGeometry.setAttribute('position', positionAttribute);
    particleGeometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    particleGeometry.setAttribute('aSize', sizeAttribute);
    particleGeometry.setAttribute('aOpacity', new THREE.BufferAttribute(opacities, 1));

    const particleMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uPixelRatio: { value: 1 },
        uMaxPointSize: { value: 16.2 },
        uLightingIntensity: { value: 1 },
        uPortraitMask: { value: portraitMaskTexture },
        uPortraitMaskReady: { value: 0 },
        uCanvasResolution: { value: new THREE.Vector2(1, 1) },
        uBackgroundOffset: { value: new THREE.Vector2() },
        uImageScale: { value: new THREE.Vector2(1, 1) },
        uImageSize: { value: new THREE.Vector2(1, 1) }
      },
      vertexShader: `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aOpacity;
        uniform float uPixelRatio;
        uniform float uMaxPointSize;
        varying vec3 vColor;
        varying float vOpacity;

        void main() {
          vColor = aColor;
          vOpacity = aOpacity;
          vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * viewPosition;
          float perspectiveScale = 10.0 / max(-viewPosition.z, 1.0);
          gl_PointSize = clamp(
            aSize * uPixelRatio * perspectiveScale,
            uPixelRatio,
            uMaxPointSize * uPixelRatio
          );
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vOpacity;
        uniform vec2 uCanvasResolution;
        uniform vec2 uBackgroundOffset;
        uniform vec2 uImageScale;
        uniform vec2 uImageSize;
        uniform float uPortraitMaskReady;
        uniform sampler2D uPortraitMask;
        uniform float uPixelRatio;
        uniform float uLightingIntensity;

        void main() {
          if (uPortraitMaskReady < 0.5) discard;
          vec2 fragmentPosition = vec2(
            gl_FragCoord.x,
            uCanvasResolution.y - gl_FragCoord.y
          ) / uPixelRatio;
          vec2 imagePosition = (fragmentPosition - uBackgroundOffset) / uImageScale;
          vec2 imageUv = imagePosition / uImageSize;
          if (
            all(greaterThanEqual(imageUv, vec2(0.0)))
            && all(lessThan(imageUv, vec2(1.0)))
            && texture2D(uPortraitMask, imageUv).r > 0.01
          ) discard;

          float radius = length(gl_PointCoord - vec2(0.5));
          float core = 1.0 - smoothstep(0.10, 0.19, radius);
          float halo = 1.0 - smoothstep(0.22, 0.5, radius);
          float glow = min(core * 0.92 + halo * 0.24, 1.0);
          vec3 coreColor = mix(vColor, vec3(1.0, 0.9, 0.72), 0.38);
          vec3 particleColor = mix(vColor, coreColor, core);
          gl_FragColor = vec4(particleColor, vOpacity * glow * uLightingIntensity);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      depthWrite: false,
      toneMapped: false
    });

    const particles = new THREE.Points(particleGeometry, particleMaterial);
    particles.frustumCulled = false;
    scene.add(particles);

    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const state = {
      heroVisible: false,
      pageVisible: !document.hidden,
      reducedMotion: motionPreference.matches,
      introPaused: heroIntroMobileViewport.matches
        && document.documentElement.classList.contains('hero-intro-pending'),
      contextAvailable: true,
      portraitMaskReady: false,
      pointerTarget: new THREE.Vector2(),
      pointerInfluence: new THREE.Vector2(),
      pointerPosition: new THREE.Vector2(),
      hasPointerPosition: false,
      lastPointerX: 0,
      lastPointerY: 0,
      lastPointerEventTime: 0,
      disposed: false
    };

    let animationFrameId = 0;
    let lastWidth = 0;
    let lastHeight = 0;
    let lastPixelRatio = 0;
    let activeParticleCount = 0;
    let elapsedTime = 0;
    let previousFrameTime = 0;

    function canRender() {
      return state.heroVisible
        && state.pageVisible
        && !state.introPaused
        && state.contextAvailable
        && state.portraitMaskReady
        && !state.disposed;
    }

    function cancelScheduledRender() {
      if (!animationFrameId) return;
      cancelAnimationFrame(animationFrameId);
      animationFrameId = 0;
    }

    function stopRendering() {
      cancelScheduledRender();
      previousFrameTime = 0;
    }

    function updateParticleLayout() {
      const isMobile = mobileViewport.matches;
      activeParticleCount = isMobile
        ? MOBILE_PARTICLE_COUNT
        : DESKTOP_PARTICLE_COUNT;
      particleGeometry.setDrawRange(0, activeParticleCount);

      const sizeMinimum = isMobile ? 5.25 : 6.6;
      const sizeMaximum = isMobile ? 8.25 : 12.6;
      const speedMinimum = isMobile ? 1.125 : 0.9;
      const speedMaximum = isMobile ? 2.625 : 2.25;
      particleMaterial.uniforms.uMaxPointSize.value = isMobile ? 10.2 : 16.2;
      particleMaterial.uniforms.uLightingIntensity.value = isMobile ? 0.5 : 1;

      const tangent = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      for (let index = 0; index < particleCount; index += 1) {
        const offset = index * 3;
        const depth = basePositions[offset + 2];
        const halfHeight = tangent * (camera.position.z - depth);
        const halfWidth = halfHeight * camera.aspect;
        const horizontalSample = normalizedPositions[index * 2];
        const horizontalDistribution = isMobile
          ? horizontalSample
          : horizontalSample - 0.28 * horizontalSample * (1 - horizontalSample);
        sizes[index] = sizeMinimum + sizeVariations[index] * (sizeMaximum - sizeMinimum);
        speeds[index] = speedMinimum + speedVariations[index] * (speedMaximum - speedMinimum);
        halfHeights[index] = halfHeight;
        basePositions[offset] = (horizontalDistribution * 1.9 - 0.95) * halfWidth;
        basePositions[offset + 1] = (normalizedPositions[index * 2 + 1] * 1.9 - 0.95)
          * halfHeight;
        positions[offset] = basePositions[offset];
        positions[offset + 1] = basePositions[offset + 1];
        positions[offset + 2] = depth;
      }

      positionAttribute.needsUpdate = true;
      sizeAttribute.needsUpdate = true;
    }

    function getBackgroundDimension(value, containerSize, imageSize) {
      if (value === 'auto') return null;
      if (value.endsWith('%')) return containerSize * parseFloat(value) / 100;
      if (value.endsWith('px')) return parseFloat(value);
      return imageSize;
    }

    function getBackgroundOffset(value, freeSpace, startKeyword, endKeyword) {
      if (value.endsWith('%')) return freeSpace * parseFloat(value) / 100;
      if (value === startKeyword) return 0;
      if (value === endKeyword) return freeSpace;
      if (value === 'center') return freeSpace * 0.5;
      return parseFloat(value) || 0;
    }

    function updatePortraitLayout() {
      if (!portraitImage || !state.portraitMaskReady) return;

      const bounds = hero.getBoundingClientRect();
      const style = window.getComputedStyle(hero);
      const size = style.backgroundSize.split(/\s+/);
      const position = style.backgroundPosition.split(/\s+/);
      let renderedWidth;
      let renderedHeight;

      if (size[0] === 'cover' || size[0] === 'contain') {
        const widthScale = bounds.width / portraitImage.naturalWidth;
        const heightScale = bounds.height / portraitImage.naturalHeight;
        const scale = size[0] === 'cover'
          ? Math.max(widthScale, heightScale)
          : Math.min(widthScale, heightScale);
        renderedWidth = portraitImage.naturalWidth * scale;
        renderedHeight = portraitImage.naturalHeight * scale;
      } else {
        renderedWidth = getBackgroundDimension(
          size[0],
          bounds.width,
          portraitImage.naturalWidth
        );
        renderedHeight = getBackgroundDimension(
          size[1] || 'auto',
          bounds.height,
          portraitImage.naturalHeight
        );
        if (renderedWidth === null && renderedHeight === null) {
          renderedWidth = portraitImage.naturalWidth;
          renderedHeight = portraitImage.naturalHeight;
        } else if (renderedWidth === null) {
          renderedWidth = renderedHeight * portraitImage.naturalWidth / portraitImage.naturalHeight;
        } else if (renderedHeight === null) {
          renderedHeight = renderedWidth * portraitImage.naturalHeight / portraitImage.naturalWidth;
        }
      }

      const offsetX = getBackgroundOffset(
        position[0] || '50%',
        bounds.width - renderedWidth,
        'left',
        'right'
      );
      const offsetY = getBackgroundOffset(
        position[1] || '50%',
        bounds.height - renderedHeight,
        'top',
        'bottom'
      );
      particleMaterial.uniforms.uBackgroundOffset.value.set(offsetX, offsetY);
      particleMaterial.uniforms.uImageScale.value.set(
        renderedWidth / portraitImage.naturalWidth,
        renderedHeight / portraitImage.naturalHeight
      );
      particleMaterial.uniforms.uImageSize.value.set(
        portraitImage.naturalWidth,
        portraitImage.naturalHeight
      );
    }

    function onPortraitImageLoad() {
      if (state.disposed) return;

      const imageWidth = portraitImage.naturalWidth;
      const imageHeight = portraitImage.naturalHeight;
      const maskCanvas = document.createElement('canvas');
      maskCanvas.width = imageWidth;
      maskCanvas.height = imageHeight;
      const context = maskCanvas.getContext('2d', { willReadFrequently: true });

      if (!context) {
        console.warn('[Hero scene] Portrait mask could not be created; keeping the CSS Hero.');
        return;
      }

      let pixels;
      try {
        context.drawImage(portraitImage, 0, 0);
        pixels = context.getImageData(0, 0, imageWidth, imageHeight).data;
      } catch (error) {
        console.warn('[Hero scene] Portrait mask could not be read; keeping the CSS Hero.', error);
        return;
      }

      const maskData = new Uint8Array(imageWidth * imageHeight);
      for (let pixel = 0, channel = 0; pixel < maskData.length; pixel += 1, channel += 4) {
        maskData[pixel] = Math.max(pixels[channel], pixels[channel + 1], pixels[channel + 2]) > 3
          ? 255
          : 0;
      }
      maskCanvas.width = 0;
      maskCanvas.height = 0;

      const nextMaskTexture = new THREE.DataTexture(
        maskData,
        imageWidth,
        imageHeight,
        THREE.RedFormat,
        THREE.UnsignedByteType
      );
      nextMaskTexture.magFilter = THREE.LinearFilter;
      nextMaskTexture.minFilter = THREE.LinearFilter;
      nextMaskTexture.generateMipmaps = false;
      nextMaskTexture.needsUpdate = true;

      const previousMaskTexture = portraitMaskTexture;
      portraitMaskTexture = nextMaskTexture;
      particleMaterial.uniforms.uPortraitMask.value = portraitMaskTexture;
      particleMaterial.uniforms.uPortraitMaskReady.value = 1;
      state.portraitMaskReady = true;
      previousMaskTexture.dispose();
      updatePortraitLayout();
      resizeRenderer();
    }

    function onPortraitImageError() {
      console.warn('[Hero scene] Portrait image could not be loaded; keeping the CSS Hero.');
    }

    function loadPortraitMask() {
      const match = window.getComputedStyle(hero).backgroundImage.match(
        /url\((?:"([^"]+)"|'([^']+)'|([^)]*))\)/
      );
      const source = match && (match[1] || match[2] || match[3]);
      if (!source) {
        console.warn('[Hero scene] Portrait image URL is unavailable; keeping the CSS Hero.');
        return;
      }

      portraitImage = new Image();
      portraitImage.addEventListener('load', onPortraitImageLoad, { once: true });
      portraitImage.addEventListener('error', onPortraitImageError, { once: true });
      portraitImage.src = new URL(source, document.baseURI).href;
    }

    function updateParticles(time, deltaTime) {
      const targetDecay = Math.exp(-deltaTime * 2.4);
      state.pointerTarget.multiplyScalar(targetDecay);
      const pointerEase = 1 - Math.exp(-deltaTime * 8);
      state.pointerInfluence.lerp(state.pointerTarget, pointerEase);
      const offsetEase = 1 - Math.exp(-deltaTime * 7);
      const pointerX = state.pointerInfluence.x;
      const pointerY = state.pointerInfluence.y;
      const clockwiseStrength = -pointerX;

      for (let index = 0; index < activeParticleCount; index += 1) {
        const offset = index * 3;
        const pointerOffset = index * 2;
        const phase = phases[index];
        const speed = speeds[index];
        const depth = basePositions[offset + 2];
        const halfHeight = halfHeights[index];
        const halfWidth = halfHeight * camera.aspect;
        const relativeX = basePositions[offset] / halfWidth - state.pointerPosition.x;
        const relativeY = basePositions[offset + 1] / halfHeight - state.pointerPosition.y;
        const distance = Math.sqrt(relativeX * relativeX + relativeY * relativeY);
        const spatialFalloff = 0.45 + 0.55 / (1 + distance * 0.65);
        const particleResponse = (0.68 + sizeVariations[index] * 0.32) * spatialFalloff;
        const targetOffsetX = (
          pointerX * halfWidth * 0.085
          + relativeY * clockwiseStrength * halfWidth * 0.06
        ) * particleResponse;
        const targetOffsetY = (
          pointerY * halfHeight * 0.085
          - relativeX * clockwiseStrength * halfHeight * 0.06
        ) * particleResponse;

        pointerOffsets[pointerOffset] += (
          targetOffsetX - pointerOffsets[pointerOffset]
        ) * offsetEase;
        pointerOffsets[pointerOffset + 1] += (
          targetOffsetY - pointerOffsets[pointerOffset + 1]
        ) * offsetEase;

        positions[offset] = basePositions[offset]
          + Math.sin(time * speed + phase) * halfWidth * horizontalDrifts[index]
          + pointerOffsets[pointerOffset];
        positions[offset + 1] = basePositions[offset + 1]
          + Math.sin(time * speed * 0.72 + phase * 1.37)
            * halfHeight * verticalDrifts[index]
          + pointerOffsets[pointerOffset + 1];
        positions[offset + 2] = depth
          + Math.sin(time * speed * 0.48 + phase) * depthDrifts[index];
      }

      positionAttribute.needsUpdate = true;
    }

    function onPointerMove(event) {
      if (state.reducedMotion || (event.pointerType && event.pointerType !== 'mouse')) return;

      const bounds = hero.getBoundingClientRect();
      if (bounds.width <= 0 || bounds.height <= 0) return;

      const x = THREE.MathUtils.clamp(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -1, 1);
      const y = THREE.MathUtils.clamp(1 - ((event.clientY - bounds.top) / bounds.height) * 2, -1, 1);
      const eventTime = Number.isFinite(event.timeStamp) ? event.timeStamp : performance.now();
      state.pointerPosition.set(x, y);

      if (!state.hasPointerPosition) {
        state.hasPointerPosition = true;
        state.lastPointerX = x;
        state.lastPointerY = y;
        state.lastPointerEventTime = eventTime;
        return;
      }

      const elapsed = Math.min(Math.max((eventTime - state.lastPointerEventTime) / 1000, 0.008), 0.1);
      const velocityX = (x - state.lastPointerX) / elapsed;
      const velocityY = (y - state.lastPointerY) / elapsed;
      const velocity = Math.hypot(velocityX, velocityY);
      if (velocity > 0.02) {
        const strength = Math.min(velocity / 1.5, 1);
        state.pointerTarget.set(
          (velocityX / velocity) * strength,
          (velocityY / velocity) * strength
        );
      } else {
        state.pointerTarget.set(0, 0);
      }

      state.lastPointerX = x;
      state.lastPointerY = y;
      state.lastPointerEventTime = eventTime;
    }

    function onPointerLeave() {
      state.hasPointerPosition = false;
      state.pointerTarget.set(0, 0);
    }

    function scheduleRender() {
      if (!canRender() || animationFrameId) return;
      animationFrameId = requestAnimationFrame(now => {
        animationFrameId = 0;
        if (!canRender()) return;

        let deltaTime = 0;
        if (!state.reducedMotion) {
          if (previousFrameTime) {
            deltaTime = Math.min(Math.max((now - previousFrameTime) / 1000, 0), 0.05);
            elapsedTime += deltaTime;
          }
          previousFrameTime = now;
        } else {
          previousFrameTime = 0;
        }

        updateParticles(elapsedTime, deltaTime);
        renderer.render(scene, camera);
        if (!state.reducedMotion) scheduleRender();
      });
    }

    function resizeRenderer() {
      if (state.disposed) return;

      const bounds = hero.getBoundingClientRect();
      const width = Math.round(bounds.width);
      const height = Math.round(bounds.height);
      if (width <= 0 || height <= 0) return;

      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      if (width !== lastWidth || height !== lastHeight || pixelRatio !== lastPixelRatio) {
        lastWidth = width;
        lastHeight = height;
        lastPixelRatio = pixelRatio;
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        particleMaterial.uniforms.uPixelRatio.value = pixelRatio;
      }

      particleMaterial.uniforms.uCanvasResolution.value.set(canvas.width, canvas.height);
      updatePortraitLayout();
      updateParticleLayout();
      scheduleRender();
    }

    function onVisibilityChange() {
      state.pageVisible = !document.hidden;
      if (state.pageVisible) resizeRenderer();
      else stopRendering();
    }

    function onMotionPreferenceChange(event) {
      state.reducedMotion = event.matches;
      previousFrameTime = 0;
      if (state.reducedMotion) {
        state.pointerTarget.set(0, 0);
        state.pointerInfluence.set(0, 0);
        pointerOffsets.fill(0);
      }
      cancelScheduledRender();
      if (state.heroVisible && state.pageVisible) scheduleRender();
    }

    function onHeroIntroPhaseChange(event) {
      state.introPaused = heroIntroMobileViewport.matches
        && event.detail?.phase === 'opening';
      if (state.introPaused) {
        stopRendering();
        return;
      }

      if (state.heroVisible && state.pageVisible) resizeRenderer();
    }

    function onContextLost(event) {
      event.preventDefault();
      state.contextAvailable = false;
      stopRendering();
      console.warn('[Hero scene] WebGL context was lost; the CSS Hero remains available.');
    }

    function onContextRestored() {
      state.contextAvailable = true;
      resizeRenderer();
    }

    const visibilityObserver = 'IntersectionObserver' in window
      ? new IntersectionObserver(entries => {
        const entry = entries.find(item => item.target === hero);
        if (!entry) return;

        state.heroVisible = entry.isIntersecting;
        if (state.heroVisible) resizeRenderer();
        else stopRendering();
      }, { threshold: 0 })
      : null;

    const resizeObserver = 'ResizeObserver' in window
      ? new ResizeObserver(resizeRenderer)
      : null;

    function dispose() {
      if (state.disposed) return;
      state.disposed = true;
      stopRendering();
      visibilityObserver?.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', resizeRenderer);
      hero.removeEventListener('pointermove', onPointerMove);
      hero.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('hero-intro-phasechange', onHeroIntroPhaseChange);
      portraitImage?.removeEventListener('load', onPortraitImageLoad);
      portraitImage?.removeEventListener('error', onPortraitImageError);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      if (motionPreference.removeEventListener) {
        motionPreference.removeEventListener('change', onMotionPreferenceChange);
      } else {
        motionPreference.removeListener(onMotionPreferenceChange);
      }
      particleGeometry.dispose();
      particleMaterial.dispose();
      portraitMaskTexture.dispose();
      renderer.dispose();
    }

    function onPageHide(event) {
      if (event.persisted) {
        state.pageVisible = false;
        stopRendering();
      } else {
        dispose();
      }
    }

    function onPageShow(event) {
      if (!event.persisted || state.disposed) return;
      state.pageVisible = !document.hidden;
      if (state.pageVisible) resizeRenderer();
    }

    resizeObserver?.observe(hero);
    window.addEventListener('resize', resizeRenderer, { passive: true });
    hero.addEventListener('pointermove', onPointerMove, { passive: true });
    hero.addEventListener('pointerleave', onPointerLeave, { passive: true });
    document.addEventListener('hero-intro-phasechange', onHeroIntroPhaseChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);

    if (motionPreference.addEventListener) {
      motionPreference.addEventListener('change', onMotionPreferenceChange);
    } else {
      motionPreference.addListener(onMotionPreferenceChange);
    }

    if (visibilityObserver) {
      visibilityObserver.observe(hero);
    } else {
      console.warn('[Hero scene] IntersectionObserver is unavailable; the WebGL canvas remains inactive.');
    }
    resizeRenderer();
    loadPortraitMask();
  }
}
