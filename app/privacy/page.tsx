import { mailReady } from '@/server/mail'
import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Privacy' }
export default function Privacy() {
  return <div className="w page prose"><h1>Privacy</h1>
    <h2>What everyone can see</h2><p>Without a login: one small photo of a horse, its name, type, colour, sire and dam, and of a stud farm its picture, name, district, description and number of horses. When a member shares a horse, by a link, the picture or its QR code, whoever opens it also sees three generations of its bloodline, its photos in a small size, up to four foals and four show results, what the owner wrote about it, stud service and sale with the price, and the name and district of the stud farm. Telephone numbers, the full address, the microchip and the DNA report are never shown there. We ask search engines such as Google not to list the pages of horses and farms.</p>
    <h2>What members can see</h2><p>Members see the bloodline, photos, owners and earlier owners, show records, covering charges, and the name, stud farm, taluka and typed address of each member. A contact number can be opened only if its owner turned it on under <Link href="/profile">My details</Link>. For one day we count how many numbers each member opens, so that nobody can collect them.</p>
    <h2>Videos</h2><p>Videos come from Instagram, YouTube or Facebook. Those sites learn of your visit only when you press play.</p>
    <h2>Against copying</h2><p>So that nobody can copy the whole studbook, we note which horses and lists each member opens, for eight days, and admin sees who opened very many. From the same notes the owner of a horse sees how many members opened it in the last seven days, but never who. For visitors we keep a code instead of the internet address. It changes every day and is deleted the next day.</p>
    <h2>What stays private</h2><p>The mobile number you registered with is seen only by you and admin. The number of a buyer who has not joined yet is seen only by the person who recorded the sale and admin. Your email address is not shown to other members. DNA reports and microchip numbers are seen only by the horse&apos;s owner, the member who listed the horse while its owner has not joined, and admin.</p>
    <h2>Blocking and reports</h2><p>If you block a member, only you see it, and they are not told. If you report a member, only admin reads it.</p>
    <h2>Your visits</h2><p>We note the last day on which you opened the site, one date only, to see how many members come back.</p>
    <h2>First steps</h2><p>We note the day on which you first share a horse, to tick it off in your list of first steps. We do not keep which horse it was or whom you sent it to.</p>
    <h2>Google login</h2><p>If you use it, Google gives us your name, email address and an account id. We use them only to log you in. We never get your Google password, and we cannot read your mail, contacts or files.</p>
    {mailReady ? <><h2>Login by email</h2><p>If you log in with a code, we send it to your email address through Gmail, a service of Google. We keep only a scrambled form of the code, for 10 minutes. We send no advertising.</p></> : null}
    <h2>Ask the studbook</h2><p>Your question is answered on our own server from the records that members can see. It is not sent to any AI company, and we do not save it. For one day we count how many questions came from your account or internet address.</p>
    <h2>Speaking instead of typing</h2><p>If you press the microphone, your browser turns your voice into words. Many browsers send the sound to a service of their maker for this, Chrome to Google. We never receive or keep your voice, only the words you then send, as if you had typed them.</p>
    <h2>Notifications</h2><p>Only if you turn them on, we keep the address that your browser gives us for sending them. A message goes through the service of your browser&apos;s maker, such as Google, Apple or Mozilla. It is encrypted, so they cannot read it. Turning notifications off or logging out removes the address.</p>
    <h2>Location</h2><p>We never ask your phone for its location. The state, district, taluka and address that you write are seen by members, the state and district by everyone. The exact place of a farm is shown only if its owner adds a Google Maps link.</p>
    <h2>Photos</h2><p>We remove hidden details, such as where a photo was taken, when you upload it.</p>
    <h2>Cookies</h2><p>We use cookies only to keep you logged in, to complete a login, and to remember your language. There are no advertising cookies.</p>
    <h2>Correct or remove your details</h2><p>Change your own details in Settings. You can <Link href="/delete-account">delete your account</Link> yourself at any time. If a record about you or your horse is wrong, use &quot;Report a mistake&quot; on the horse&apos;s page and admin will check it.</p></div>
}
