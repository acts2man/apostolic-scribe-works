import { Link } from "react-router-dom";
import { LEGAL, LegalPage } from "@/components/site/Legal";

export default function Privacy() {
  return (
    <LegalPage eye="Privacy" title="Privacy Policy"
      lede="What Ministry OS keeps about you, why, who helps us run it, and how to have it removed.">
      <h2>Who we are</h2>
      <p>Ministry OS is run by {LEGAL.company} ("we", "us"). This policy covers the website and the app at getministryos.com.</p>

      <h2>What we keep</h2>
      <ul>
        <li><b>Your account.</b> Your email address, the name you give, an optional photo, and the answers you give when you set up (role, experience, preaching style).</li>
        <li><b>What you make and save.</b> Sermons and drafts, studies, notes, highlights and bookmarks, the sermons and recordings you add to train your voice profile, and what you write in Walk in Victory: your nightly watch, prayers, fasts and the things you share with the companion.</li>
        <li><b>Recordings.</b> When you record or upload audio, we turn it into text and keep the text. Audio you upload to your library is kept until you delete it.</li>
        <li><b>Billing.</b> Payments are handled by Stripe. We keep your plan, your Stripe customer number and your billing dates. We never see or store your card number.</li>
        <li><b>Usage.</b> Which tools you use and how much, so we can keep the service running, set fair limits and understand our costs; and the ordinary technical logs every web service keeps.</li>
      </ul>
      <p>Walk in Victory can hold very personal things. It sits behind its own PIN, it is only ever shown to you, and it is never used to train anything for anyone else.</p>

      <h2>How we use it</h2>
      <ul>
        <li>To run the tools you ask for: to draft in your own voice, to answer your questions, to show your studies and your walk back to you.</li>
        <li>To bill you, and to tell you about your account.</li>
        <li>To keep the service safe and working, and to fix what breaks.</li>
      </ul>
      <p>Your sermons and voice profile shape what is drafted for <b>your</b> account only. We do not sell your information, we do not show you advertising, and we do not use advertising trackers.</p>

      <h2>Who helps us run it</h2>
      <p>We use a small number of companies to provide the service. Each one only gets what it needs for its part:</p>
      <ul>
        <li><b>Supabase</b> stores the database, sign-in and uploaded files.</li>
        <li><b>Anthropic</b> writes drafts, studies and companion replies from what you send. <b>OpenAI</b> turns recordings into text, reads text aloud, and indexes your library so it can be searched. Under their business terms, neither uses what we send them to train their models by default.</li>
        <li><b>Stripe</b> takes payments.</li>
        <li><b>Netlify</b> hosts the website. <b>Resend</b> delivers email from the contact form.</li>
      </ul>
      <p>We may also share information if the law requires it, or to protect the safety of a person.</p>

      <h2>How long we keep it, and deleting it</h2>
      <p>We keep your information while your account is open. You can delete your account yourself at any time from <Link to="/account">My account → Profile</Link>. That removes your account and everything in it straight away and cancels any subscription. Copies in our database provider's backups are overwritten within a short period after that. Payment records Stripe must keep by law stay with Stripe.</p>

      <h2>Your choices</h2>
      <p>You can see and change most of your information in the app. You can ask us for a copy of it, to correct it, or to delete it, by writing to {LEGAL.email}. Depending on where you live you may have further rights under local law; we will honour them.</p>

      <h2>Cookies and storage</h2>
      <p>The app keeps you signed in by storing a sign-in token in your browser, and remembers a few settings there. There are no advertising or tracking cookies.</p>

      <h2>Children</h2>
      <p>Ministry OS is not meant for children under 13, and we do not knowingly keep information about them. If you believe a child has made an account, write to us and we will delete it.</p>

      <h2>Security</h2>
      <p>Your information is sent over encrypted connections and each account can only read its own records. No system is perfectly secure; if something goes wrong that affects you, we will tell you.</p>

      <h2>Changes</h2>
      <p>If we change this policy we will post the new version here with a new date, and tell you in the app or by email if the change matters.</p>
    </LegalPage>
  );
}
