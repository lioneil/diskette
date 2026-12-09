<template>
  <Transition
    enter-active-class="slide-y-reverse-transition-entering"
    leave-active-class="slide-y-reverse-transition-leaving"
  >
    <slot />
  </Transition>
</template>

<style scoped>
/* Transition applies these classes to the slot's root element, which this component's scope does not reach */
:global(.slide-y-reverse-transition-entering) {
  animation: slide-y-reverse-transition-in var(--dur-slow) var(--ease-out) both;
}

:global(.slide-y-reverse-transition-leaving) {
  animation: slide-y-reverse-transition-out var(--dur-slow) var(--ease-out) both;
}

@keyframes slide-y-reverse-transition-in {
  from {
    opacity: 0;
    transform: translateY(24px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}

@keyframes slide-y-reverse-transition-out {
  from {
    opacity: 1;
    transform: none;
  }
  to {
    opacity: 0;
    transform: translateY(24px);
  }
}
</style>
