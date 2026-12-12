import { Router } from 'express';
import {
  getTrips,
  getTripById,
  createTrip,
  updateTrip,
  deleteTrip,
  optimizeTripRoute,
  getPopularLocations,
  discoverLocations,
} from '../controllers/tripController.js';

const router = Router();

router.get('/locations', getPopularLocations);
router.get('/locations/discover', discoverLocations);

router.get('/trips', getTrips);
router.post('/trips/optimize', optimizeTripRoute);
router.get('/trips/:id', getTripById);
router.post('/trips', createTrip);
router.put('/trips/:id', updateTrip);
router.delete('/trips/:id', deleteTrip);

export default router;
