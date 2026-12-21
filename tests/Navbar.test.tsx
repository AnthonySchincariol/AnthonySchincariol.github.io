import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { Navbar } from '../src/components/Navbar'
it('shows one explained disabled launcher without contacting the server', () => {
  vi.stubEnv('VITE_HUB_URL', '')
  const fetchSpy = vi.spyOn(globalThis, 'fetch')
  try {
    render(<Navbar current="Home" />)
    const hub = screen.getByRole('button', { name: 'Activity Hub' })
    expect(hub).toBeDisabled()
    expect(hub).toHaveAccessibleDescription('Server URL not configured')
    expect(fetchSpy).not.toHaveBeenCalled()
  } finally {
    fetchSpy.mockRestore()
    vi.unstubAllEnvs()
  }
})
it('marks the active link and returns focus on Escape', async () => {
  const user = userEvent.setup()
  render(<Navbar current="About" />)
  const toggle = screen.getByRole('button', { name: 'Menu' })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await user.click(toggle)
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  const about = screen.getByRole('link', { name: 'About' })
  expect(about).toHaveAttribute('aria-current', 'page')
  about.focus()
  await user.keyboard('{Escape}')
  expect(toggle).toHaveFocus()
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
})
