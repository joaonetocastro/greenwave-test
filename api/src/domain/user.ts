export enum UserRole {
    ADMIN = 'ADMIN',
    COMMON_USER = 'COMMON_USER'
};

export interface User {
    id: string;
    username: string;
    role: UserRole;
}