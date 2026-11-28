import { useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { errorMessage } from '../services/api.js'
import { updateProfile, updateTelegram } from '../services/learning.js'
import { Button, FormField, InlineMessage } from '../components/ui.jsx'
import { PageHeading } from '../components/StudyComponents.jsx'

export default function SettingsPage() {
  const { user, setUser } = useAuth()
  const [name, setName] = useState(user?.name || '')
  const [email, setEmail] = useState(user?.email || '')
  const [chatId, setChatId] = useState(user?.telegramChatId || '')
  const [profileState, setProfileState] = useState({ loading: false, error: '', success: '' })
  const [telegramState, setTelegramState] = useState({ loading: false, error: '', success: '' })

  async function saveProfile(event) {
    event.preventDefault()
    setProfileState({ loading: true, error: '', success: '' })
    try {
      const response = await updateProfile({ name: name.trim(), email: email.trim() })
      setUser(response.user)
      setName(response.user.name)
      setEmail(response.user.email)
      setProfileState({ loading: false, error: '', success: 'Profile saved.' })
    } catch (error) { setProfileState({ loading: false, error: errorMessage(error, 'Profile could not be saved.'), success: '' }) }
  }

  async function saveTelegram(event) {
    event.preventDefault()
    setTelegramState({ loading: true, error: '', success: '' })
    try {
      const response = await updateTelegram(chatId.trim())
      setUser(response.user)
      setChatId(response.user.telegramChatId || '')
      setTelegramState({ loading: false, error: '', success: 'Telegram chat ID saved. Delivery is not verified yet.' })
    } catch (error) { setTelegramState({ loading: false, error: errorMessage(error, 'Telegram chat ID could not be saved.'), success: '' }) }
  }

  return <>
    <PageHeading title="Settings" description="Manage your account and revision reminders." />
    <section className="max-w-[640px] border-b border-border pb-8"><h2 className="mb-4 text-lg font-extrabold text-ink">Profile</h2>{profileState.error && <InlineMessage variant="error" className="mb-4">{profileState.error}</InlineMessage>}{profileState.success && <InlineMessage variant="success" className="mb-4">{profileState.success}</InlineMessage>}<form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2"><FormField id="settings-name" label="Name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={80}/><FormField id="settings-email" label="Email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254}/><div className="sm:col-span-2"><Button type="submit" loading={profileState.loading} disabled={profileState.loading || !name.trim() || !email.trim()}>Save profile</Button></div></form></section>
    <section className="max-w-[640px] py-8"><h2 className="mb-2 text-lg font-extrabold text-ink">Telegram reminders</h2><p className="mb-4 text-sm leading-6 text-muted">Connect a Telegram chat to receive revision prompts when the reminder workflow is configured.</p>{telegramState.error && <InlineMessage variant="error" className="mb-4">{telegramState.error}</InlineMessage>}{telegramState.success && <InlineMessage variant="success" className="mb-4">{telegramState.success}</InlineMessage>}<form onSubmit={saveTelegram} className="grid gap-4"><FormField id="telegram-chat-id" label="Telegram chat ID" value={chatId} onChange={(event) => setChatId(event.target.value)} maxLength={64} placeholder="e.g. 123456789" hint="Open your bot in Telegram and send /start, then use the chat ID provided by your bot setup."/><div><Button type="submit" loading={telegramState.loading} disabled={telegramState.loading}>Save Telegram chat ID</Button></div></form><div className="mt-5 rounded-card bg-recessed p-4 text-sm leading-6 text-graphite"><p className="font-bold text-ink">Set up a Telegram bot</p><ol className="mt-2 list-decimal space-y-1 pl-5"><li>In Telegram, message <span className="font-mono text-xs">@BotFather</span> and use <span className="font-mono text-xs">/newbot</span>.</li><li>Copy the bot token into the n8n Telegram credential.</li><li>Start a conversation with your new bot. Configure the chat ID in this form.</li></ol></div></section>
  </>
}
