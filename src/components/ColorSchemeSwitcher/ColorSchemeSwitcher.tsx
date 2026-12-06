import { type JSX, onMount, createSignal } from 'solid-js';
import styles from './colorSchemeSwitcher.module.scss';

export type ColorScheme = 'light dark' | 'light' | 'dark';

export interface ColorSchemeSwitcherMessages {
  colorSchemeSwitcher: string;
  colorSchemeSystem: string;
  colorSchemeLight: string;
  colorSchemeDark: string;
}

export interface ColorSchemeSwitcherProps {
  messages: ColorSchemeSwitcherMessages;
}

function isColorScheme(value: string | null | undefined): value is ColorScheme {
  return value === 'light dark' || value === 'light' || value === 'dark';
}

function applyColorScheme(scheme: ColorScheme) {
  document.documentElement.style.colorScheme = scheme;
  document
    .querySelector('meta[name="color-scheme"]')
    ?.setAttribute('content', scheme);
  localStorage.setItem('color-scheme', scheme);
}

export function ColorSchemeSwitcher(props: ColorSchemeSwitcherProps) {
  const [colorScheme, setColorScheme] = createSignal<ColorScheme>('light dark');

  const storeColorScheme = (scheme: ColorScheme) => {
    applyColorScheme(scheme);
    setColorScheme(scheme);
  };

  const handleRadioInput: JSX.EventHandlerUnion<
    HTMLInputElement,
    InputEvent
  > = (evt) => {
    const value = evt.currentTarget.value;
    if (isColorScheme(value)) {
      storeColorScheme(value);
    }
  };

  onMount(() => {
    const stored = localStorage.getItem('color-scheme');
    const fromMeta = document
      .querySelector('meta[name="color-scheme"]')
      ?.getAttribute('content');
    const current = isColorScheme(stored)
      ? stored
      : isColorScheme(fromMeta)
      ? fromMeta
      : 'light dark';
    storeColorScheme(current);
  });

  return (
    <fieldset class={styles.colorSchemeSwitcher}>
      <legend class="visually-hidden">
        {props.messages.colorSchemeSwitcher}
      </legend>
      <label aria-label={props.messages.colorSchemeSystem}>
        <input
          type="radio"
          name="color-scheme"
          value="light dark"
          checked={colorScheme() === 'light dark'}
          onInput={handleRadioInput}
        />
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 256 256"
          width="24"
          height="24"
          aria-hidden="true"
          class="icon"
        >
          <rect width="256" height="256" fill="none"></rect>
          <rect x="24" y="40" width="208" height="160" rx="24"></rect>
          <path d="M160,216H96a8,8,0,0,0,0,16h64a8,8,0,0,0,0-16Z"></path>
        </svg>
      </label>
      <label aria-label={props.messages.colorSchemeLight}>
        <input
          type="radio"
          name="color-scheme"
          value="light"
          checked={colorScheme() === 'light'}
          onInput={handleRadioInput}
        />
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 256 256"
          width="24"
          height="24"
          aria-hidden="true"
          class="icon"
        >
          <rect width="256" height="256" fill="none"></rect>
          <path d="M120,40V16a8,8,0,0,1,16,0V40a8,8,0,0,1-16,0Zm8,24a64,64,0,1,0,64,64A64.07,64.07,0,0,0,128,64ZM58.34,69.66A8,8,0,0,0,69.66,58.34l-16-16A8,8,0,0,0,42.34,53.66Zm0,116.68-16,16a8,8,0,0,0,11.32,11.32l16-16a8,8,0,0,0-11.32-11.32ZM192,72a8,8,0,0,0,5.66-2.34l16-16a8,8,0,0,0-11.32-11.32l-16,16A8,8,0,0,0,192,72Zm5.66,114.34a8,8,0,0,0-11.32,11.32l16,16a8,8,0,0,0,11.32-11.32ZM48,128a8,8,0,0,0-8-8H16a8,8,0,0,0,0,16H40A8,8,0,0,0,48,128Zm80,80a8,8,0,0,0-8,8v24a8,8,0,0,0,16,0V216A8,8,0,0,0,128,208Zm112-88H216a8,8,0,0,0,0,16h24a8,8,0,0,0,0-16Z"></path>
        </svg>
      </label>
      <label aria-label={props.messages.colorSchemeDark}>
        <input
          type="radio"
          name="color-scheme"
          value="dark"
          checked={colorScheme() === 'dark'}
          onInput={handleRadioInput}
        />
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 256 256"
          width="24"
          height="24"
          aria-hidden="true"
          class="icon"
        >
          <rect width="256" height="256" fill="none"></rect>
          <path d="M240,96a8,8,0,0,1-8,8H216v16a8,8,0,0,1-16,0V104H184a8,8,0,0,1,0-16h16V72a8,8,0,0,1,16,0V88h16A8,8,0,0,1,240,96ZM144,56h8v8a8,8,0,0,0,16,0V56h8a8,8,0,0,0,0-16h-8V32a8,8,0,0,0-16,0v8h-8a8,8,0,0,0,0,16Zm65.14,94.33A88.07,88.07,0,0,1,105.67,46.86a8,8,0,0,0-10.6-9.06A96,96,0,1,0,218.2,160.93a8,8,0,0,0-9.06-10.6Z"></path>
        </svg>
      </label>
    </fieldset>
  );
}
