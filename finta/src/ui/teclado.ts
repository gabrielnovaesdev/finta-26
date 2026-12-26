// Letters on the screen for who plays with a gamepad: OK on a text field opens it.
import { clear, h } from './dom.ts';
const ROWS = ['ABCDEFGHIJ', 'KLMNOPQRST', 'UVWXYZÁÉÍÓ', 'ÚÃÕÇ012345', '6789-. '];
export function typing(field: HTMLInputElement, close: () => void): HTMLElement {
  const max = field.maxLength > 0 ? field.maxLength : 20, out = h('output.digitado'), put = (v: string) => { field.value = v.slice(0, max); field.dispatchEvent(new Event('input', { bubbles: true })); clear(out, field.value ? document.createTextNode(field.value) : h('span.soft', null, 'Digite o nome')); };
  const el = h('div.janela', { role: 'dialog', 'aria-modal': 'true', label: 'Teclado' }, h('section.teclado', null, out, ROWS.map(r => h('div.fila', null, [...r].map(c => h('button.botao', { label: c === ' ' ? 'Espaço' : c, on: () => put(field.value + c) }, document.createTextNode(c === ' ' ? '␣' : c))))), h('div.fileira', null, h('button.botao', { on: () => put(field.value.slice(0, -1)) }, 'Apagar'), h('button.principal', { on: close }, 'Pronto')))); put(field.value); return el;
}
