import Design from '../models/Design.js';

// POST /api/designs — create new design
export const createDesign = async (req, res) => {
    try {
        const { name, roomData, furniture } = req.body;

        const design = await Design.create({
            name: name || 'Untitled Design',
            user: req.user._id,
            roomData,
            furniture: furniture || [],
        });

        res.status(201).json({ success: true, design });
    } catch (error) {
        console.error('Create design error:', error.message);
        res.status(500).json({ success: false, message: 'Failed to create design.' });
    }
};

// GET /api/designs — get all designs for the logged-in user
export const getUserDesigns = async (req, res) => {
    try {
        const designs = await Design.find({ user: req.user._id }).sort({ updatedAt: -1 });
        res.status(200).json({ success: true, designs });
    } catch (error) {
        console.error('Get designs error:', error.message);
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

// GET /api/designs/:id — get single design
export const getDesignById = async (req, res) => {
    try {
        const design = await Design.findById(req.params.id);

        if (!design) {
            return res.status(404).json({ success: false, message: 'Design not found.' });
        }

        // Verify ownership
        if (design.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized.' });
        }

        res.status(200).json({ success: true, design });
    } catch (error) {
        console.error('Get design error:', error.message);
        res.status(500).json({ success: false, message: 'Server error.' });
    }
};

// PUT /api/designs/:id — update design
export const updateDesign = async (req, res) => {
    try {
        const design = await Design.findById(req.params.id);

        if (!design) {
            return res.status(404).json({ success: false, message: 'Design not found.' });
        }

        if (design.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized.' });
        }

        const { name, roomData, furniture } = req.body;
        if (name !== undefined) design.name = name;
        if (roomData !== undefined) design.roomData = roomData;
        if (furniture !== undefined) design.furniture = furniture;

        await design.save();

        res.status(200).json({ success: true, design });
    } catch (error) {
        console.error('Update design error:', error.message);
        res.status(500).json({ success: false, message: 'Failed to update design.' });
    }
};

// DELETE /api/designs/:id — delete design
export const deleteDesign = async (req, res) => {
    try {
        const design = await Design.findById(req.params.id);

        if (!design) {
            return res.status(404).json({ success: false, message: 'Design not found.' });
        }

        if (design.user.toString() !== req.user._id.toString()) {
            return res.status(403).json({ success: false, message: 'Not authorized.' });
        }

        await Design.findByIdAndDelete(req.params.id);

        res.status(200).json({ success: true, message: 'Design deleted.' });
    } catch (error) {
        console.error('Delete design error:', error.message);
        res.status(500).json({ success: false, message: 'Failed to delete design.' });
    }
};
