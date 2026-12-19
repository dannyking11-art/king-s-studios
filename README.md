# King's Studios website

Needs Node.js 22.13 or newer.

## Start
- Windows: double-click `start.bat`
- Any system: run `npm install` once, then `npm start`

Then open:
- Website: http://localhost:3000
- Admin: http://localhost:3000/admin (username `admin`, password from `.env`)

Open the website through that address, not by double-clicking `index.html`.

## Before you put it online
Change `ADMIN_PASSWORD` in `.env`. The admin refuses to work on a real domain while it is still `change-this-password`.

## Adding new work
Open `/admin` > **Upload work**, pick photos (many at once), set the title, place and category, then press **Upload all**.
They appear on the website straight away. Use the **Catalogue** tab to rename or delete work.
The first start includes 10 sample photos; delete them from the Catalogue tab.

## Where things are saved
- `database/lenslight.db`: contact messages and the catalogue list
- `uploads/`: your uploaded photos

Back up both to keep your data. Hosting needs a Node.js host that keeps these files between restarts.

## Moving from an older copy
Copy `database/lenslight.db` and the `uploads` folder from the old copy into this one to keep your messages and photos.
