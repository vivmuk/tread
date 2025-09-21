# Tread Bike Assignment System

A web application for managing bike assignments in fitness classes with visual layout matching the exact bike positioning. Users can upload participant data via Excel files or images and assign them to specific bike positions with a print-friendly layout.

## Features

- **Visual Bike Layout**: Exact replica of the 38-bike layout shown in fitness class booking systems
- **Multiple Input Methods**: 
  - Excel/CSV file upload (.xlsx, .xls, .csv)
  - Image upload with Venice AI Vision (extracts names and bike numbers from screenshots)
  - Manual entry
- **Interactive Assignment**: 
  - Drag and drop participants to bikes
  - Click bikes to assign/unassign
  - Auto-assignment feature
- **Print-Ready**: Single-page print layout optimized for class handouts
- **Editable Class Info**: Click to edit class title, time, location, and instructor
- **Data Persistence**: Automatically saves and restores your work

## Quick Start

1. **Clone the repository**:
   ```bash
   git clone git@github.com:vivmuk/tread.git
   cd tread
   ```

2. **Open the application**:
   - Simply open `index.html` in your web browser
   - No server setup required - it's a pure client-side application

3. **Start assigning bikes**:
   - Upload an Excel file with participant names and bike numbers
   - Or manually add participants
   - Drag participants to bike positions or click bikes to assign

## File Format Support

Your Excel or CSV file should contain columns with participant information. The system automatically detects common column names:

### Supported Column Names:
- **Name columns**: `Name`, `Participant`, `Participant Name`
- **Bike columns**: `Bike Number`, `Bike`, `Number`

### Example File Structure:
```
| Name          | Bike Number |
|---------------|-------------|
| John Smith    | 15          |
| Jane Doe      | 23          |
| Mike Johnson  | 7           |
```

### Supported File Types:
- **Excel files**: `.xlsx`, `.xls`
- **CSV files**: `.csv` (comma-separated values)

**Note**: If bike numbers are provided in the file, participants will be automatically assigned to those bikes.

## Usage Guide

### Uploading Data

1. **Excel/CSV Upload**:
   - Click "Upload Excel/CSV File"
   - Select your .xlsx, .xls, or .csv file
   - Participants will be automatically loaded and assigned if bike numbers are provided

2. **Screenshot Upload with Venice AI**:
   - Take a photo/screenshot of your participant list (see detailed instructions in the app)
   - Click "Upload Screenshot" and select your image
   - Venice AI Vision will automatically extract names and bike numbers
   - Works with photos of booking systems, emails, printed lists, or any document showing assignments

3. **Manual Entry**:
   - Enter participant name
   - Optionally specify bike number (1-38)
   - Click "Add Participant"

### Assigning Bikes

1. **Drag and Drop**:
   - Drag participants from the left panel to any bike position
   - Visual feedback shows valid drop zones

2. **Click Assignment**:
   - Click any empty bike to see available participants
   - Click an occupied bike to clear the assignment

3. **Auto Assignment**:
   - Click "Auto Assign" to automatically assign unassigned participants to available bikes

### Managing Assignments

- **Clear All**: Remove all bike assignments (participants remain in the list)
- **Save Layout**: Saves your current setup (automatically restored on page reload)
- **Print Layout**: Opens print dialog with optimized single-page layout

### Editing Class Information

Click on any of the class details to edit:
- Class title
- Date and time
- Location
- Instructor name

## Technical Details

### Browser Compatibility
- Modern browsers (Chrome, Firefox, Safari, Edge)
- No server required - runs entirely in the browser
- Uses local storage for data persistence

### Dependencies
- **SheetJS (xlsx)**: For Excel file parsing
- **Venice AI Vision API**: For image text extraction and processing
- **Google Fonts**: Inter font family
- Pure HTML5, CSS3, and vanilla JavaScript

### File Structure
```
tread/
├── index.html          # Main application page
├── styles.css          # All styling including print styles
├── script.js           # Application logic and functionality
└── README.md           # This file
```

## Customization

### Modifying the Bike Layout
The bike grid is automatically generated for 38 bikes in a 10-column layout. To modify:

1. Change the bike count in `createBikeLayout()` method
2. Adjust CSS grid columns in `.bikes-grid` class
3. Update validation in bike number inputs

### Styling Customization
- Edit `styles.css` for visual changes
- Print styles are in the `@media print` section
- Responsive breakpoints available for mobile devices

### Adding Features
The modular class structure makes it easy to extend:
- Add new file format support in upload handlers
- Implement OCR for image processing
- Add export functionality (PDF, etc.)

## Troubleshooting

### File Upload Issues
- Ensure your Excel/CSV file has clear column headers
- Check that bike numbers are between 1-38
- Try saving as .xlsx if using older Excel formats
- For CSV files, ensure proper comma separation and UTF-8 encoding

### Print Layout Problems
- Use Chrome or Firefox for best print results
- Check print preview before printing
- Ensure "Print backgrounds" is enabled in browser settings

### Data Not Saving
- Check if browser allows local storage
- Clear browser cache if experiencing issues
- Data is automatically saved when making changes

## Future Enhancements

- [x] Venice AI Vision for image uploads
- [ ] PDF export functionality
- [ ] Multiple class layouts support
- [ ] Participant check-in system
- [ ] Integration with fitness class booking systems
- [ ] Batch image processing
- [ ] Custom Venice AI prompts for different image formats

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is open source. Feel free to use and modify for your fitness studio needs.

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Create an issue in the GitHub repository
3. Ensure you're using a supported browser

---

**Happy bike assigning! 🚴‍♀️🚴‍♂️**
