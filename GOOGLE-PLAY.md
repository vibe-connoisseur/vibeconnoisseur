# Where's The Vibe on Google Play

The Android app is the same app as the iPhone one, built from the same code by
Codemagic. It has Near me, saved events, reminders, sharing, the in-app browser
and haptics.

Not in the Android app yet:

- **Push notifications for friends.** These need Google Firebase, which can be added later. Reminders for saved events work, because they are scheduled on the phone.
- **Sign in with Apple.** Android users sign in with the email code.

## 1. Google Play developer account (one-off $25)

1. Go to play.google.com/console/signup and sign in with the Google account that will own the app.
2. Choose the account type:
   - **Personal**: quickest. Before the app can go public, Google requires a closed test with **at least 12 testers opted in for 14 days in a row**.
   - **Organisation**: needs a registered business and a free D-U-N-S number from Dun & Bradstreet, which can take a few weeks. The 12-tester rule applies to new personal accounts.
3. Developer name: this is what shows on Google Play, so it can be "The Vibe Connoisseur".
4. Verify your identity with photo ID, and verify a phone with the Play Console app when asked.

## 2. Create the app

Play Console > Create app:

- App name: Where's The Vibe
- Default language: English (United Kingdom)
- App or game: App. Free or paid: Free
- Tick the declarations and Create app.

## 3. Upload key in Codemagic

Codemagic > Team settings > Code signing identities > Android keystores > Upload:

| Field | Value |
| --- | --- |
| Keystore file | `wtv-upload-key.jks` |
| Keystore password | (sent separately) |
| Key alias | `wtv_upload` |
| Key password | same as the keystore password |
| Reference name | `wtv_upload_key` (must match exactly) |

Keep a private copy of the file and password. If they are ever lost, Google can
reset the upload key, because Play App Signing holds the real app signing key.

## 4. First build

Codemagic > the app > Start new build > workflow **Android app to Google Play**,
branch `main`. When it finishes, download the `.aab` file from the build's
Artifacts.

The first build will say publishing failed. That is expected: Google only
accepts automatic uploads after the first one has been done by hand.

## 5. Closed test (the 12 testers)

1. Play Console > Test and release > Testing > Closed testing > Create track (or use "Alpha").
2. Testers: create an email list and add at least 12 Google account emails (the ones they use on their Android phones). Save.
3. Create release > Play App Signing: keep Google's default > upload the `.aab` > Release name `1.0.0` > Next > Save and publish.
4. Copy the **join link** from the Testers tab and send it to the testers. Each tester opens it on their Android phone, taps Become a tester, then installs from Google Play.
5. The 14 days count from when 12 testers have opted in. Testers who leave the test reset their own count, so ask them to keep the app installed and open it now and then.

## 6. App content (Play Console > Policy > App content)

- **Privacy policy**: `https://vibeconnoisseur.netlify.app/privacy.html`
- **App access**: All functionality is available without special access. (Accounts are optional and sign-up is open to anyone.)
- **Ads**: No ads.
- **Content rating**: fill in the questionnaire with category "All Other App Types". Answer Yes to users interacting and sharing content (posts, friends), and to references to alcohol (nightlife events).
- **Target audience**: 18 and over.
- **News app**: No.
- **Data safety**:
  - Data is encrypted in transit: Yes. Users can request deletion: Yes.
  - Delete account URL: `https://vibeconnoisseur.netlify.app/privacy.html#delete-account`
  - **Personal info > Email address**: collected, not shared, optional, for App functionality, Account management and Developer communications.
  - **Personal info > Name**: collected, optional, App functionality.
  - **Personal info > User IDs**: collected, optional, App functionality and Account management.
  - **Photos and videos > Photos, Videos**: collected, optional, App functionality (posts and event flyers).
  - **App activity > Other user-generated content**: collected, optional, App functionality (submitted events, bios).
  - **App activity > Other actions**: collected, optional, App functionality (saved events, follows, friends).
  - **Location**: not collected. It is used on the phone only and never sent.
  - Nothing is used for advertising or sold.

## 7. Store listing (Grow users > Store presence > Main store listing)

- **Short description** (80 characters max):
  `Find events, lounges and parties near you in London, Manchester and the Midlands.`
- **Full description**:

  ```
  Where's The Vibe is the event map from The Vibe Connoisseur. Find Afrobeats, Amapiano, R&B and Dancehall nights, day parties, brunches, socials and lounges across London, Manchester and the Midlands.

  Browse events on the map or by date, filter by type, area and age range, and see what's on tonight and this weekend.

  Save events and get reminders the day before and on the day.
  Near me sorts events by distance and shows you on the map.
  Lounges: cuisine, average spend, photos, Instagram and directions.
  Follow brands and DJs, add friends and see the events they save.
  Vibe News and Vibe Approved picks from The Vibe Connoisseur.
  Brands and promoters can submit their events for approval.

  Accounts are optional. No ads.
  ```

- **App icon**: `play-icon-512.png`
- **Feature graphic**: `play-feature-graphic.png`
- **Phone screenshots**: `play-screenshot-1.png`, `play-screenshot-2.png` (at least 2; screenshots taken on an Android phone can be added later)
- **Category**: Events. Contact email: `vibeconnoisseur@outlook.com`. Website: `https://vibeconnoisseur.netlify.app`

## 8. Automatic uploads after the first one

1. console.cloud.google.com > create a project (or pick one) > APIs and services > Library > enable **Google Play Android Developer API**.
2. IAM and admin > Service accounts > Create service account, name it `codemagic`. Skip roles. Open it > Keys > Add key > JSON. A file downloads.
3. Play Console > Users and permissions > Invite new users > paste the service account's email (ends in `iam.gserviceaccount.com`) > App permissions > Where's The Vibe > tick **Release to testing tracks** and **Release apps to production** > Invite.
4. Codemagic > the app > Environment variables: name `GCLOUD_SERVICE_ACCOUNT_CREDENTIALS`, value = the whole JSON file contents, group `google_play`, tick Secure > Add.

From then on each Android build uploads itself to Closed testing.

## 9. Going public

After 14 days with 12 testers, Play Console > Dashboard > **Apply for production**.
Google asks a few questions about the test (how testers were found, what feedback
changed). Approval usually takes up to 7 days. Then Production > Create release >
add the latest build from the library > roll out.

## Shipping an update

Change `ANDROID_VERSION_NAME` in `codemagic.yaml` for a new version number, then
start the Android workflow. The version code goes up automatically.
