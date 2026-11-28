import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CodigoInput from '../../src/components/CodigoInput.jsx';
import { TEMA_KEY, ThemeProvider, useTema } from '../../src/context/ThemeContext.jsx';

function Codigo({ inicial = '', onValor = () => {} }) {
  const [v, setV] = useState(inicial);
  return <CodigoInput value={v} onChange={(x) => { setV(x); onValor(x); }} idPrimeiro="c" />;
}
const casa = (n) => screen.getByLabelText(`Dígito ${n}`);

describe('CodigoInput', () => {
  it('digita, avança, apaga e volta', async () => {
    const u = userEvent.setup();
    const onValor = vi.fn();
    render(<Codigo onValor={onValor} />);
    await u.click(casa(1));
    await u.keyboard('12a3');
    expect(onValor).toHaveBeenLastCalledWith('123');
    expect(casa(4)).toHaveFocus();
    await u.keyboard('{Backspace}'); // casa 4 vazia: apaga a 3 e volta
    expect(onValor).toHaveBeenLastCalledWith('12');
    expect(casa(3)).toHaveFocus();
    await u.click(casa(1));
    await u.keyboard('{Backspace}'); // casa 1 cheia: só limpa, o resto não anda
    expect(onValor).toHaveBeenLastCalledWith(' 2');
    await u.keyboard('{Backspace}'); // casa 1 vazia e sem anterior: nada muda
    expect(casa(1)).toHaveFocus();
    await u.keyboard('{ArrowRight}');
    expect(casa(2)).toHaveFocus();
    await u.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(casa(1)).toHaveFocus();
    await u.keyboard('{Tab}');
  });

  it('cola o código inteiro e aceita o preenchimento automático', () => {
    const onValor = vi.fn();
    render(<Codigo onValor={onValor} />);
    fireEvent.paste(casa(1), { clipboardData: { getData: () => '98 76-54' } });
    expect(onValor).toHaveBeenLastCalledWith('987654');
    expect(casa(6)).toHaveFocus();
    fireEvent.paste(casa(2), { clipboardData: { getData: () => 'abc' } });
    expect(onValor).toHaveBeenCalledTimes(1);
    fireEvent.change(casa(3), { target: { value: '111' } });
    expect(onValor).toHaveBeenLastCalledWith('98111');
    fireEvent.change(casa(1), { target: { value: 'x' } });
    expect(onValor).toHaveBeenCalledTimes(2);
  });

  it('marca inválido e desabilita', () => {
    render(<CodigoInput value="12" onChange={() => {}} invalido disabled />);
    expect(casa(1)).toHaveAttribute('aria-invalid', 'true');
    expect(casa(6)).toBeDisabled();
  });
});

function MostraTema() {
  const { tema, escuro, setTema } = useTema();
  return (
    <>
      <p>{tema}-{String(escuro)}</p>
      <button type="button" onClick={() => setTema('escuro')}>escuro</button>
      <button type="button" onClick={() => setTema('claro')}>claro</button>
    </>
  );
}

function mediaQuery(matches) {
  const ouvintes = new Set();
  const mq = { matches, addEventListener: (_t, f) => ouvintes.add(f), removeEventListener: (_t, f) => ouvintes.delete(f) };
  window.matchMedia = vi.fn(() => mq);
  return { mudar: (m) => ouvintes.forEach((f) => f({ matches: m })), ouvintes };
}

describe('ThemeProvider', () => {
  afterEach(() => { delete window.matchMedia; document.documentElement.className = ''; });

  it('segue o sistema até a pessoa escolher, e lembra a escolha', () => {
    const sistema = mediaQuery(false);
    const { unmount } = render(<ThemeProvider><MostraTema /></ThemeProvider>);
    expect(screen.getByText('sistema-false')).toBeInTheDocument();
    act(() => sistema.mudar(true));
    expect(screen.getByText('sistema-true')).toBeInTheDocument();
    expect(document.documentElement).toHaveClass('dark');
    fireEvent.click(screen.getByText('claro'));
    expect(document.documentElement).not.toHaveClass('dark');
    expect(localStorage.getItem(TEMA_KEY)).toBe('claro');
    fireEvent.click(screen.getByText('escuro'));
    expect(screen.getByText('escuro-true')).toBeInTheDocument();
    unmount();
    expect(sistema.ouvintes.size).toBe(0);
  });

  it('usa o tema salvo; ignora valor estranho; funciona sem matchMedia e sem armazenamento', () => {
    localStorage.setItem(TEMA_KEY, 'escuro');
    mediaQuery(false);
    const r1 = render(<ThemeProvider><MostraTema /></ThemeProvider>);
    expect(screen.getByText('escuro-true')).toBeInTheDocument();
    r1.unmount();

    localStorage.setItem(TEMA_KEY, 'roxo');
    delete window.matchMedia;
    const r2 = render(<ThemeProvider><MostraTema /></ThemeProvider>);
    expect(screen.getByText('sistema-false')).toBeInTheDocument();
    r2.unmount();

    const get = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('x'); });
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('x'); });
    render(<ThemeProvider><MostraTema /></ThemeProvider>);
    fireEvent.click(screen.getByText('escuro'));
    expect(screen.getByText('escuro-true')).toBeInTheDocument();
    get.mockRestore(); set.mockRestore();
  });
});
