import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import axios from 'axios'

const AssetDetail = () => {
  const { id } = useParams()
  const [asset, setAsset] = useState(null)
  useEffect(() => {
    axios.get(`http://localhost:8000/api/catalog/assets/${id}`).then(res => setAsset(res.data)).catch(() => setAsset(null))
  }, [id])
  if (!asset) return <div className="text-center py-12">Loading...</div>
  return (
    <div>
      <h2 className="text-3xl font-bold mb-6">{asset.name}</h2>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface p-6 rounded-2xl border border-muted/20">
          <h3 className="text-xl font-semibold mb-4">Metadata</h3>
          <p><strong>Type:</strong> {asset.type}</p>
          <p><strong>Owner:</strong> {asset.owner || 'Not assigned'}</p>
          <p><strong>Description:</strong> {asset.description || 'Not provided'}</p>
          <p><strong>Governance Score:</strong> {asset.governance?.score}%</p>
        </div>
        <div className="bg-surface p-6 rounded-2xl border border-muted/20">
          <h3 className="text-xl font-semibold mb-4">PII Detection</h3>
          {asset.pii_detected?.length > 0 ? (
            <ul>
              {asset.pii_detected.map((pii, index) => (
                <li key={index} className="mb-2">
                  <strong>{pii.column_name}</strong>: {pii.pii_type} ({pii.confidence})
                </li>
              ))}
            </ul>
          ) : (
            <p>No PII detected</p>
          )}
        </div>
      </div>
    </div>
  )
}

export default AssetDetail