<template>
  <div class="auth">
    <div class="brilho brilho-1" aria-hidden="true" />
    <div class="brilho brilho-2" aria-hidden="true" />
    <section class="cartao">
      <span class="cartao-topo" aria-hidden="true" />
      <img class="marca" src="/images/logo-copaza.png" alt="CopazIA" />
      <slot />
    </section>
  </div>
</template>

<style scoped>
.auth {
  position: relative;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  overflow: hidden;
  background:
    radial-gradient(circle at 12% 18%, rgba(20, 184, 166, 0.24), transparent 42%),
    radial-gradient(circle at 88% 82%, rgba(20, 184, 166, 0.14), transparent 45%),
    var(--navy);
}

.auth::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.045) 1px, transparent 1px);
  background-size: 44px 44px;
  mask-image: radial-gradient(circle at 50% 40%, #000 0%, transparent 75%);
  pointer-events: none;
}

.brilho {
  position: absolute;
  border-radius: 50%;
  filter: blur(90px);
  pointer-events: none;
}

.brilho-1 {
  top: -12%;
  left: -10%;
  width: 420px;
  height: 420px;
  background: rgba(20, 184, 166, 0.32);
}

.brilho-2 {
  bottom: -16%;
  right: -12%;
  width: 480px;
  height: 480px;
  background: rgba(15, 118, 110, 0.28);
}

.cartao {
  position: relative;
  width: min(440px, 100%);
  background: #fff;
  border-radius: 22px;
  padding: 44px 40px 36px;
  box-shadow: 0 32px 70px -18px rgba(11, 31, 51, 0.55), 0 0 0 1px rgba(11, 31, 51, 0.05);
  overflow: hidden;
  animation: entrada-cartao 0.45s ease;
}

@keyframes entrada-cartao {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.cartao-topo {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, var(--teal), var(--teal-bright));
}

.marca {
  display: block;
  height: 38px;
  width: auto;
  margin: 0 auto 32px;
}

@media (max-width: 480px) {
  .cartao {
    padding: 36px 24px 28px;
  }
}
</style>
