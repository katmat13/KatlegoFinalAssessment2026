import { test, expect } from '../../src/fixtures/customFixtures';
import * as path from 'node:path';
import { NetworkMonitor } from '../../src/utils/NetworkMonitor';

const profilePicturePath = path.resolve('src/fixtures/profilepicture.jpg');

test('Verify user can update profile picture', async ({
  page,
  loginPage,
  homePage,
  userProfilePage
}) => {
  // Start monitoring API responses
  const networkMonitor = new NetworkMonitor(page);
  networkMonitor.startMonitoring();
  
  const username = process.env.NDOSI_USERNAME;
  const password = process.env.NDOSI_PASSWORD;
  
  if (!username || !password) {
    throw new Error('Ndosi login credentials are missing');
  }

  await loginPage.performFullLogin(username, password);
  await homePage.verifyHomePageIsDisplayed();
  await homePage.navigateToUserProfilePage();

  const originalPicture = await userProfilePage.getProfilePictureUrl();
  await userProfilePage.navigateToEditProfile();
  await userProfilePage.uploadProfilePicture(profilePicturePath);
  await userProfilePage.saveProfileChanges();

  await expect(page).toHaveURL(/#profile/);
  await expect.poll(() => userProfilePage.getProfilePictureUrl()).not.toBe(originalPicture);
  await userProfilePage.verifyProfilePictureUpdated();
  const updatedPicture = await userProfilePage.getProfilePictureUrl();

  await page.reload();
  await expect.poll(() => userProfilePage.getProfilePictureUrl()).toBe(updatedPicture);

  const screenshot = await page.screenshot({
    path: test.info().outputPath('profile-picture-updated.png'),
    fullPage: true
  });
  await test.info().attach('Updated Profile Picture', {
    body: screenshot,
    contentType: 'image/png'
  });

  // Validate API response codes
  await networkMonitor.validateResponseCodes();
});
