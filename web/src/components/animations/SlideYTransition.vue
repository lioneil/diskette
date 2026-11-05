<template>
  <Transition mode="out-in" enter-active-class="slide-y-transition-entering">
    <slot />
  </Transition>
</template>

<style scoped>
:global(.slide-y-transition-entering) {
  animation: slide-y-transition-in var(--dur-fast) var(--ease) both;
}

@keyframes slide-y-transition-in {
  from {
    opacity: 0;
    transform: translateY(-4px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  /* The global reduced-motion rule cuts every animation to 1ms, and this fade still runs for its normal duration */
  :global(.slide-y-transition-entering) {
    animation-duration: var(--dur-fast) !important;
  }

  @keyframes slide-y-transition-in {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
}
</style>
