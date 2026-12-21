export function ActivityHubButton() {
  return (
    <div className="hub">
      <button disabled aria-describedby="hub-info">
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <rect x="2.5" y="7" width="11" height="8" rx="2" />
          <path d="M5 7V5a3 3 0 0 1 6 0v2" />
        </svg>
        Activity Hub
      </button>
      <small id="hub-info">
        {import.meta.env.VITE_HUB_URL ? 'Availability checks pending' : 'Server URL not configured'}
      </small>
    </div>
  )
}
