import {test as base } from '@playwright/test';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';
import { UserProfilePage } from '../pages/UserProfilePage';
//import { AdminPage } from '../pages/AdminPage.ts';
//import { InstructorPage } from '../pages/InstructorPage';

type CustomFixtures = {
    loginPage: LoginPage;
    homePage: HomePage;
    userProfilePage: UserProfilePage;

};

export const test = base.extend<CustomFixtures>({
    loginPage: async ({ page }, use) => {
        await use(new LoginPage(page));
    },

    homePage: async ({ page }, use) => {
        await use(new HomePage(page));
    },

        userProfilePage: async ({ page }, use) => {
        await use(new UserProfilePage(page));
    }

});

export { expect } from '@playwright/test';