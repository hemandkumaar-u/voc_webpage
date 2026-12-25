import { Request, Response, Router } from 'express';
import { sendResponse } from '../utils/apiResponse.util';
import adminRouter from './admin.route';
import announcementRouter from './announcement.route';
import applicationRouter from './application.route';
import authRouter from './auth.route';
import badgeRouter from './badge.route';
import contentRouter from './content.route';
import devApplicationRouter from './devApplication.route';
import eventRouter from './event.route';
import galleryRouter from './gallery.route';
import patrolRouter from './patrol.route';
import quartermasterRouter from './quartermaster.route';
import teamRouter from './team.route';
import userRouter from './user.route';

const rootRouter = Router();

const healthHandler = (_req: Request, res: Response) => {
  sendResponse(res, 200, 'VOC Scout Group API is healthy', {
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
};

rootRouter.get('/health', healthHandler);

const v1Router = Router();
v1Router.get('/health', healthHandler);
v1Router.use('/auth', authRouter);
v1Router.use('/users', userRouter);
v1Router.use('/events', eventRouter);
v1Router.use('/gallery', galleryRouter);
v1Router.use('/badges', badgeRouter);
v1Router.use('/content', contentRouter);
v1Router.use('/applications', applicationRouter);
v1Router.use('/dev-applications', devApplicationRouter);
v1Router.use('/patrols', patrolRouter);
v1Router.use('/quartermaster', quartermasterRouter);
v1Router.use('/announcements', announcementRouter);
v1Router.use('/team', teamRouter);
v1Router.use('/admin', adminRouter);

rootRouter.use('/v1', v1Router);

export default rootRouter;
