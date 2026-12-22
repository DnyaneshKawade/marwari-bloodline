import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = { title: 'Privacy' }
export default function Privacy() {
  return <div className="w page prose"><h1>Privacy</h1>
    <h2>What everyone can see</h2><p>Horses and their bloodline, photos, owners and earlier owners, show records, covering charges, and the name, stud farm, taluka and typed address of each member. A contact number is shown only if you turn it on under <Link href="/profile">My details</Link>.</p>
    <h2>What stays private</h2><p>The mobile number you log in with is seen only by you and admin. Your email address is not shown to other members. DNA reports and microchip numbers are seen only by the horse&apos;s owner, the member who listed the horse while its owner has not joined, and admin.</p>
    <h2>Google login</h2><p>If you use it, Google gives us your name, email address and an account id. We use them only to log you in. We never get your Google password, and we cannot read your mail, contacts or files.</p>
    <h2>Location</h2><p>&quot;Near me&quot; asks your phone for its location once, rounds it to about 1 km, and uses it for that search. We do not save it to your account. The map shows the main town of a taluka, never the exact farm. The exact place of a farm is shown only if its owner adds a Google Maps link. Opening a map loads it from OpenFreeMap.</p>
    <h2>Photos</h2><p>We remove hidden details, such as where a photo was taken, when you upload it.</p>
    <h2>Cookies</h2><p>We use cookies only to keep you logged in, to complete a login, and to remember your language. There are no advertising cookies.</p>
    <h2>Correct or remove your details</h2><p>Change your own details under My details. If a record about you or your horse is wrong, use &quot;Report a mistake&quot; on the horse&apos;s page and admin will check it.</p></div>
}
