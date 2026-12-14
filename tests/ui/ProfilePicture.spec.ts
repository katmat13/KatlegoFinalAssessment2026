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

  // Navigate to My Profile
  await homePage.navigateToUserProfilePage();

  // Capture original profile picture URL
  const originalPicture = await userProfilePage.getProfilePictureUrl();

  // Capture profile picture BEFORE update
  const beforeScreenshot = await page.screenshot({
    path: test.info().outputPath('profile-picture-before.png'),
    fullPage: true
  });

  await test.info().attach('BEFORE - Profile Picture', {
    body: beforeScreenshot,
    contentType: 'image/png'
  });

  // Open Edit Profile
  await userProfilePage.navigateToEditProfile();

  // Upload new picture
  await userProfilePage.uploadProfilePicture(profilePicturePath);

  // Save changes
  await userProfilePage.saveProfileChanges();

  // Verify profile picture changed
  await expect(page).toHaveURL(/#profile/);
  await expect.poll(() => userProfilePage.getProfilePictureUrl()).not.toBe(originalPicture);
  await userProfilePage.verifyProfilePictureUpdated();

  // Store updated picture URL
  const updatedPicture = await userProfilePage.getProfilePictureUrl();

  // Refresh the page to verify persistence
  await page.reload();

  // Verify picture persists
  await expect.poll(() => userProfilePage.getProfilePictureUrl()).toBe(updatedPicture);

  // Capture profile picture AFTER update
  const afterScreenshot = await page.screenshot({
    path: test.info().outputPath('profile-picture-after.png'),
    fullPage: true
  });

  await test.info().attach('AFTER - Profile Picture', {
    body: afterScreenshot,
    contentType: 'image/png'
  });

  // Validate API response codes
  await networkMonitor.validateResponseCodes();
});
